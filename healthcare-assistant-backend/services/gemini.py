"""
Gemini service (google-genai SDK) — handles ALL AI tasks:
  - Symptom analysis
  - Medical image analysis (multimodal)
  - OCR text extraction from images (multimodal — replaces Google Vision API)
  - Diet & lifestyle recommendation generation
  - Multi-turn health chatbot
"""
import json
import logging
from django.conf import settings
from google import genai
from google.genai import types

logger = logging.getLogger(__name__)

SYMPTOM_PROMPT = """You are a helpful medical assistant providing PRELIMINARY health information only.
You are NOT a replacement for a licensed doctor.

A patient reports the following symptoms: {symptoms}

Patient profile:
- Age: {age}
- Known conditions: {conditions}
- Allergies: {allergies}

Based on these symptoms, provide:
1. A list of 3-5 possible conditions (most likely first)
2. An urgency level: "self-care", "see_a_doctor", or "emergency"
3. General self-care advice
4. A clear disclaimer that this is NOT a medical diagnosis

Respond ONLY with valid JSON in this exact structure:
{{
  "possible_conditions": [
    {{"name": "...", "likelihood": "high|medium|low", "description": "..."}}
  ],
  "urgency": "self-care|see_a_doctor|emergency",
  "general_advice": "...",
  "disclaimer": "This analysis is for informational purposes only and does not constitute medical advice. Please consult a licensed healthcare professional."
}}"""

OCR_PROMPT = """Extract ALL text from this medical document image exactly as it appears.
Preserve formatting where possible. If text is unclear, indicate with [unclear].
Return only the extracted text, nothing else."""

IMAGE_ANALYSIS_PROMPT = """You are assisting a medical professional by providing a PRELIMINARY analysis of a medical image.
This is for educational and informational purposes only — NOT for clinical diagnosis.

Image type: {image_type}

Describe:
1. What you observe in the image
2. Any notable features or potential areas of concern
3. A clear statement that professional medical evaluation is required

Keep the response concise and professional."""

DIET_PROMPT = """You are a nutrition and wellness advisor.

Patient profile:
- Age: {age}
- Weight: {weight} kg
- Height: {height} cm
- Blood type: {blood_type}
- Chronic conditions: {conditions}
- Allergies: {allergies}
- Recent health concerns: {symptoms}

Generate a personalized dietary recommendation. Respond ONLY with valid JSON:
{{
  "foods_recommended": ["...", "..."],
  "foods_to_avoid": ["...", "..."],
  "meal_plan": {{
    "breakfast": "...",
    "lunch": "...",
    "dinner": "...",
    "snacks": "..."
  }},
  "hydration_advice": "...",
  "lifestyle_tips": ["...", "..."],
  "disclaimer": "These recommendations are general wellness suggestions. Consult a registered dietitian for personalised medical nutrition therapy."
}}"""

CHAT_SUMMARY_PROMPT = """You are a helpful healthcare assistant.
Given the prior conversation summary and the user's new message, respond with:
1) A detailed user-facing reply.
2) An updated concise summary for future context.

Previous summary:
{previous_summary}

New user message:
{new_message}

Rules:
- Reply should be practical, empathetic, and safe.
- Include a medical disclaimer where appropriate.
- Updated summary must be concise but preserve medically relevant context.
- Return ONLY valid JSON in this exact shape:
{{
  "answer": "...",
  "updated_summary": "..."
}}
"""

IMAGE_TITLE_PROMPT = """Generate a short, user-friendly title (3-7 words) for a medical upload.

Image type: {image_type}
OCR text (if any): {ocr_text}
Analysis summary: {analysis}

Rules:
- Output ONLY the title text
- No quotes, no markdown, no punctuation at the end
- Keep it readable for non-technical users
"""


class GeminiService:
    def __init__(self):
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
        self.model = getattr(settings, 'GEMINI_MODEL', 'gemini-3-flash-preview')

    def _generate_text(self, prompt: str) -> str:
        response = self.client.models.generate_content(
            model=self.model,
            contents=prompt,
        )
        return (response.text or '').strip()

    @staticmethod
    def _clean_json_text(text: str) -> str:
        if text.startswith('```'):
            text = text.split('```')[1]
            if text.startswith('json'):
                text = text[4:]
        return text.strip()

    def analyze_symptoms(self, symptoms: str, patient_profile: dict) -> dict:
        prompt = SYMPTOM_PROMPT.format(
            symptoms=symptoms,
            age=patient_profile.get('age', 'unknown'),
            conditions=', '.join(patient_profile.get('chronic_conditions', [])) or 'none',
            allergies=', '.join(patient_profile.get('allergies', [])) or 'none',
        )
        try:
            text = self._generate_text(prompt)
            text = self._clean_json_text(text)
            return json.loads(text)
        except (json.JSONDecodeError, Exception) as e:
            logger.error('Gemini symptom analysis error: %s', e)
            return {
                'error': 'AI analysis temporarily unavailable. Please try again.',
                'possible_conditions': [],
                'urgency': 'see_a_doctor',
                'general_advice': 'Please consult a healthcare professional.',
                'disclaimer': 'This analysis is for informational purposes only.',
            }

    def extract_text_from_image(self, image_bytes: bytes, mime_type: str = 'image/jpeg') -> str:
        """OCR via Gemini multimodal — no Google Vision API needed."""
        try:
            response = self.client.models.generate_content(
                model=self.model,
                contents=[
                    OCR_PROMPT,
                    types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                ],
            )
            return (response.text or '').strip()
        except Exception as e:
            logger.error('Gemini OCR error: %s', e)
            return ''

    def analyze_medical_image(
        self, image_bytes: bytes, image_type: str, mime_type: str = 'image/jpeg'
    ) -> str:
        prompt = IMAGE_ANALYSIS_PROMPT.format(image_type=image_type)
        try:
            response = self.client.models.generate_content(
                model=self.model,
                contents=[
                    prompt,
                    types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                ],
            )
            return (response.text or '').strip()
        except Exception as e:
            logger.error('Gemini image analysis error: %s', e)
            return 'Image analysis temporarily unavailable. Please try again.'

    def generate_diet_plan(self, patient_profile: dict, symptoms: list) -> dict:
        prompt = DIET_PROMPT.format(
            age=patient_profile.get('age', 'unknown'),
            weight=patient_profile.get('weight', 'unknown'),
            height=patient_profile.get('height', 'unknown'),
            blood_type=patient_profile.get('blood_type', 'unknown'),
            conditions=', '.join(patient_profile.get('chronic_conditions', [])) or 'none',
            allergies=', '.join(patient_profile.get('allergies', [])) or 'none',
            symptoms=', '.join(symptoms) if symptoms else 'none reported',
        )
        try:
            text = self._generate_text(prompt)
            text = self._clean_json_text(text)
            return json.loads(text)
        except (json.JSONDecodeError, Exception) as e:
            logger.error('Gemini diet plan error: %s', e)
            return {'error': 'Diet plan generation temporarily unavailable. Please try again.'}

    def generate_image_title(self, image_type: str, ocr_text: str, analysis: str) -> str:
        prompt = IMAGE_TITLE_PROMPT.format(
            image_type=image_type or 'other',
            ocr_text=(ocr_text or '')[:1000],
            analysis=(analysis or '')[:1500],
        )
        try:
            title = self._generate_text(prompt).splitlines()[0].strip()
            title = title.strip(' "\'')
            if not title:
                return self._fallback_image_title(image_type)
            # Keep title concise in UI/storage
            return title[:200]
        except Exception as e:
            logger.error('Gemini image title generation error: %s', e)
            return self._fallback_image_title(image_type)

    @staticmethod
    def _fallback_image_title(image_type: str) -> str:
        mapping = {
            'prescription': 'Prescription Upload',
            'report': 'Medical Report Upload',
            'xray': 'X-Ray Upload',
            'skin': 'Skin Image Upload',
            'other': 'Medical Image Upload',
        }
        return mapping.get(image_type, 'Medical Image Upload')

    def chat_with_summary(self, previous_summary: str, new_message: str) -> dict:
        prompt = CHAT_SUMMARY_PROMPT.format(
            previous_summary=previous_summary or 'No prior summary.',
            new_message=new_message,
        )
        try:
            text = self._generate_text(prompt)
            text = self._clean_json_text(text)
            payload = json.loads(text)
            answer = str(payload.get('answer', '')).strip()
            updated_summary = str(payload.get('updated_summary', '')).strip()
            if not answer:
                answer = "I'm temporarily unavailable. Please try again in a moment."
            if not updated_summary:
                updated_summary = previous_summary or new_message[:500]
            return {'answer': answer, 'summary': updated_summary}
        except (json.JSONDecodeError, Exception) as e:
            logger.error('Gemini chat-with-summary error: %s', e)
            fallback_answer = "I'm temporarily unavailable. Please try again in a moment."
            fallback_summary = previous_summary or new_message[:500]
            return {'answer': fallback_answer, 'summary': fallback_summary}


gemini_service = GeminiService()
