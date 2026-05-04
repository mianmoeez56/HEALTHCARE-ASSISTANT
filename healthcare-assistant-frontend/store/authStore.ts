import { create } from 'zustand';
import { deleteToken, getToken, setToken } from '../utils/tokenStorage';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: 'patient' | 'doctor';
  phone: string;
  date_joined: string;
  patient_profile?: {
    gender: 'male' | 'female' | '';
    age: number | null;
    weight: number | null;
    height: number | null;
    blood_type: string;
    chronic_conditions: string[];
    allergies: string[];
    assigned_doctors: number[];
  } | null;
  doctor_profile?: {
    specialty: string;
    license_number: string;
    hospital: string;
    bio: string;
  } | null;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserProfile | null;
  isLoaded: boolean;

  setTokens: (access: string, refresh: string) => Promise<void>;
  setUser: (user: UserProfile) => void;
  logout: () => Promise<void>;
  loadFromStorage: () => Promise<void>;
}

const ACCESS_KEY = 'healthcare_access_token';
const REFRESH_KEY = 'healthcare_refresh_token';

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  isLoaded: false,

  setTokens: async (access, refresh) => {
    await setToken(ACCESS_KEY, access);
    await setToken(REFRESH_KEY, refresh);
    set({ accessToken: access, refreshToken: refresh });
  },

  setUser: (user) => set({ user }),

  logout: async () => {
    await deleteToken(ACCESS_KEY);
    await deleteToken(REFRESH_KEY);
    set({ accessToken: null, refreshToken: null, user: null });
  },

  loadFromStorage: async () => {
    const access = await getToken(ACCESS_KEY);
    const refresh = await getToken(REFRESH_KEY);
    set({ accessToken: access, refreshToken: refresh, isLoaded: true });
  },
}));
