import axios from 'axios';
import { API_BASE_URL } from '../constants/config';
import { getToken, setToken } from '../utils/tokenStorage';
import { useAuthStore } from '../store/authStore';

const ACCESS_KEY = 'healthcare_access_token';
const REFRESH_KEY = 'healthcare_refresh_token';
let isHandlingAuthFailure = false;

async function handleAuthFailure() {
  if (isHandlingAuthFailure) return;
  isHandlingAuthFailure = true;
  try {
    await useAuthStore.getState().logout();
  } finally {
    isHandlingAuthFailure = false;
  }
}

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach access token to every request
apiClient.interceptors.request.use(async (config) => {
  const token = await getToken(ACCESS_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401, try refreshing the token once
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refresh = await getToken(REFRESH_KEY);
        if (!refresh) throw new Error('No refresh token');
        const { data } = await axios.post(`${API_BASE_URL}/api/auth/token/refresh/`, {
          refresh,
        });
        await setToken(ACCESS_KEY, data.access);
        originalRequest.headers.Authorization = `Bearer ${data.access}`;
        return apiClient(originalRequest);
      } catch {
        await handleAuthFailure();
      }
    }
    if (error.response?.status === 401) {
      await handleAuthFailure();
    }
    return Promise.reject(error);
  },
);

// ── Auth ──────────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: {
    email: string;
    name: string;
    role: 'patient' | 'doctor';
    phone?: string;
    age?: number;
    gender?: 'male' | 'female';
    password: string;
    password_confirm: string;
  }) => apiClient.post('/auth/register/', data),

  login: (email: string, password: string) =>
    apiClient.post('/auth/login/', { email, password }),

  logout: (refresh: string) =>
    apiClient.post('/auth/logout/', { refresh }),

  me: () => apiClient.get('/auth/me/'),

  updateMe: (data: { name?: string; phone?: string }) =>
    apiClient.patch('/auth/me/', data),

  getPatientProfile: () => apiClient.get<PatientProfileData>('/auth/me/patient-profile/'),

  updatePatientProfile: (data: Partial<PatientProfileData>) =>
    apiClient.patch<PatientProfileData>('/auth/me/patient-profile/', data),

  getDoctorProfile: () => apiClient.get('/auth/me/doctor-profile/'),

  updateDoctorProfile: (data: object) =>
    apiClient.patch('/auth/me/doctor-profile/', data),
};

export interface PatientProfileData {
  gender: 'male' | 'female' | '';
  age: number | null;
  weight: number | null;
  height: number | null;
  blood_type: string;
  chronic_conditions: string[];
  allergies: string[];
  assigned_doctors?: number[];
}

export interface SymptomSession {
  id: number;
  symptoms_text: string;
  ai_response: {
    possible_conditions?: Array<{
      name: string;
      likelihood: 'high' | 'medium' | 'low' | string;
      description: string;
    }>;
    urgency?: 'self-care' | 'see_a_doctor' | 'emergency' | string;
    general_advice?: string;
    disclaimer?: string;
    error?: string;
  };
  urgency_level: string;
  created_at: string;
}

export interface MedicalImageResult {
  id: number;
  image_type: string;
  ai_title: string;
  original_filename: string;
  mime_type: string;
  ocr_text: string;
  ai_analysis: string;
  uploaded_at: string;
  presigned_url: string | null;
}

export const symptomsApi = {
  analyze: (symptoms_text: string) =>
    apiClient.post<SymptomSession>('/symptoms/analyze/', { symptoms_text }),

  history: () => apiClient.get<SymptomSession[]>('/symptoms/history/'),
  stats: () => apiClient.get<PatientSymptomStats>('/symptoms/stats/'),
};

export const imagesApi = {
  list: () => apiClient.get<MedicalImageResult[]>('/images/'),

  upload: async (formData: FormData) => {
    const token = await getToken(ACCESS_KEY);
    // Use a direct axios call here so browser can set multipart boundary correctly.
    try {
      return await axios.post<MedicalImageResult>(`${API_BASE_URL}/api/images/upload/`, formData, {
        timeout: 120000,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await handleAuthFailure();
      }
      throw error;
    }
  },
};

export interface DoctorPatientSummary {
  id: number;
  name: string;
  email: string;
  phone: string;
  profile: {
    age: number | null;
    blood_type: string;
    chronic_conditions: string[];
  } | null;
}

export interface DoctorDirectoryItem {
  id: number;
  name: string;
  email: string;
  specialty: string;
  specialty_label: string;
  hospital: string;
  is_assigned: boolean;
}

export interface DoctorNote {
  id: number;
  doctor: number;
  doctor_name: string;
  patient: number;
  clinical_note: string;
  diagnosis: string;
  treatment_plan: string;
  created_at: string;
  updated_at: string;
}

export interface DoctorPatientDetail {
  patient: DoctorPatientSummary;
  patient_profile: {
    age: number | null;
    weight: number | null;
    height: number | null;
    blood_type: string;
    chronic_conditions: string[];
    allergies: string[];
  };
  symptom_history: SymptomSession[];
  medical_images: MedicalImageResult[];
  doctor_notes: DoctorNote[];
}

export const doctorApi = {
  dashboardStats: () => apiClient.get<DoctorDashboardStats>('/doctors/dashboard-stats/'),
  listPatients: () => apiClient.get<DoctorPatientSummary[]>('/doctors/patients/'),
  directory: (q?: string) =>
    apiClient.get<DoctorDirectoryItem[]>('/doctors/directory/', { params: q ? { q } : {} }),
  assignDoctor: (doctorId: number) => apiClient.post(`/doctors/assign/${doctorId}/`),
  unassignDoctor: (doctorId: number) => apiClient.post(`/doctors/unassign/${doctorId}/`),

  patientDetail: (patientId: number) =>
    apiClient.get<DoctorPatientDetail>(`/doctors/patients/${patientId}/`),

  addNote: (
    patientId: number,
    payload: { clinical_note: string; diagnosis?: string; treatment_plan?: string },
  ) => apiClient.post<DoctorNote>(`/doctors/patients/${patientId}/notes/`, payload),
};

export interface PatientSymptomStats {
  total_sessions: number;
  urgency_counts: {
    'self-care': number;
    see_a_doctor: number;
    emergency: number;
  };
  trend_last_7_days: Array<{ date: string | null; count: number }>;
}

export interface DoctorDashboardStats {
  total_assigned_patients: number;
  total_symptom_sessions: number;
  total_medical_images: number;
  total_notes_written: number;
  urgency_counts: {
    'self-care': number;
    see_a_doctor: number;
    emergency: number;
  };
  top_patients_by_sessions: Array<{
    patient_id: number;
    patient_name: string;
    symptom_sessions: number;
  }>;
}

export interface DietRecommendation {
  id: number;
  based_on_session: number | null;
  recommendation_data: {
    foods_recommended?: string[];
    foods_to_avoid?: string[];
    meal_plan?: {
      breakfast?: string;
      lunch?: string;
      dinner?: string;
      snacks?: string;
    };
    hydration_advice?: string;
    lifestyle_tips?: string[];
    disclaimer?: string;
    error?: string;
  };
  generated_at: string;
  valid_until: string | null;
  is_active: boolean;
  days_remaining: number;
}

export interface ChatMessage {
  id: number;
  thread: number;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatThread {
  id: number;
  title: string;
  updated_at: string;
}

export const recommendationsApi = {
  generate: () => apiClient.post<DietRecommendation>('/recommendations/generate/'),
  current: () => apiClient.get<DietRecommendation | null>('/recommendations/'),
};

export const chatbotApi = {
  threads: () => apiClient.get<ChatThread[]>('/chatbot/threads/'),
  send: (message: string, thread_id?: number) =>
    apiClient.post<{ reply: string; message: ChatMessage; thread: ChatThread }>('/chatbot/message/', {
      message,
      thread_id: thread_id ?? null,
    }),
  history: (threadId?: number) =>
    apiClient.get<ChatMessage[]>('/chatbot/history/', {
      params: threadId ? { thread_id: threadId } : {},
    }),
};
