"""
Seed the production backend with 2 doctors per specialty (48 total).
Run: python scripts/seed_doctors.py
"""
import json
import urllib.request
import urllib.error
import sys

BASE_URL = "https://16.170.230.123.nip.io"
DEFAULT_PASSWORD = "Doctor@1234"

DOCTORS = [
    # ── Cardiologist ──────────────────────────────────────────────────────────
    {"name": "Dr. James Carter", "email": "james.carter.cardio@medicareapp.com",
     "specialty": "cardiologist", "hospital": "City Heart & Vascular Center",
     "license_number": "MD-48291",
     "bio": "Board-certified cardiologist with 15 years of experience in interventional cardiology and heart failure management."},
    {"name": "Dr. Sophia Reeves", "email": "sophia.reeves.cardio@medicareapp.com",
     "specialty": "cardiologist", "hospital": "St. Mary's Medical Center",
     "license_number": "MD-63847",
     "bio": "Specialist in preventive cardiology and echocardiography with a focus on women's cardiovascular health."},

    # ── Neurologist / Neurosurgeon ────────────────────────────────────────────
    {"name": "Dr. Ethan Morrison", "email": "ethan.morrison.neuro@medicareapp.com",
     "specialty": "neurologist_neurosurgeon", "hospital": "University Neuroscience Center",
     "license_number": "MD-72134",
     "bio": "Expert in stroke management, epilepsy, and movement disorders with over 12 years of clinical practice."},
    {"name": "Dr. Aisha Patel", "email": "aisha.patel.neuro@medicareapp.com",
     "specialty": "neurologist_neurosurgeon", "hospital": "Regional Medical Center",
     "license_number": "MD-59301",
     "bio": "Neurosurgeon specializing in minimally invasive brain and spine surgery, including tumor resection."},

    # ── Pediatrician ──────────────────────────────────────────────────────────
    {"name": "Dr. Olivia Bennett", "email": "olivia.bennett.peds@medicareapp.com",
     "specialty": "pediatrician", "hospital": "Children's Medical Center",
     "license_number": "MD-81023",
     "bio": "Dedicated pediatrician with expertise in child development, vaccinations, and adolescent medicine."},
    {"name": "Dr. Marcus Rivera", "email": "marcus.rivera.peds@medicareapp.com",
     "specialty": "pediatrician", "hospital": "City General Hospital",
     "license_number": "MD-44712",
     "bio": "Pediatric specialist with 10 years of experience in neonatal care and pediatric infectious diseases."},

    # ── Gynecologist / Obstetrician ───────────────────────────────────────────
    {"name": "Dr. Rachel Huang", "email": "rachel.huang.gyn@medicareapp.com",
     "specialty": "gynecologist_obstetrician", "hospital": "Women's Health & Maternity Hospital",
     "license_number": "MD-93210",
     "bio": "Ob-Gyn specializing in high-risk pregnancies, minimally invasive gynecologic surgery, and reproductive health."},
    {"name": "Dr. Fatima Al-Rashid", "email": "fatima.alrashid.gyn@medicareapp.com",
     "specialty": "gynecologist_obstetrician", "hospital": "St. Mary's Medical Center",
     "license_number": "MD-67489",
     "bio": "Expert in laparoscopic gynecological procedures and maternal-fetal medicine with 14 years of experience."},

    # ── Dermatologist ─────────────────────────────────────────────────────────
    {"name": "Dr. Noah Campbell", "email": "noah.campbell.derm@medicareapp.com",
     "specialty": "dermatologist", "hospital": "Advanced Skin & Laser Clinic",
     "license_number": "MD-55128",
     "bio": "Board-certified dermatologist specializing in skin cancer detection, cosmetic dermatology, and eczema management."},
    {"name": "Dr. Layla Hassan", "email": "layla.hassan.derm@medicareapp.com",
     "specialty": "dermatologist", "hospital": "University Hospital",
     "license_number": "MD-38974",
     "bio": "Expert in pediatric dermatology, psoriasis, and autoimmune skin conditions with a focus on holistic patient care."},

    # ── Ophthalmologist ───────────────────────────────────────────────────────
    {"name": "Dr. William Chen", "email": "william.chen.oph@medicareapp.com",
     "specialty": "ophthalmologist", "hospital": "City Eye Institute",
     "license_number": "MD-71650",
     "bio": "Ophthalmologist specializing in cataract surgery, LASIK, and management of glaucoma and diabetic retinopathy."},
    {"name": "Dr. Elena Vasquez", "email": "elena.vasquez.oph@medicareapp.com",
     "specialty": "ophthalmologist", "hospital": "Regional Medical Center",
     "license_number": "MD-29847",
     "bio": "Retinal specialist with expertise in age-related macular degeneration, retinal detachments, and ocular oncology."},

    # ── Orthopedic Surgeon ────────────────────────────────────────────────────
    {"name": "Dr. Samuel Wright", "email": "samuel.wright.ortho@medicareapp.com",
     "specialty": "orthopedic_surgeon", "hospital": "Sports Medicine & Orthopedic Center",
     "license_number": "MD-84219",
     "bio": "Orthopedic surgeon with 16 years of experience in joint replacement, sports injuries, and spinal disorders."},
    {"name": "Dr. Priya Sharma", "email": "priya.sharma.ortho@medicareapp.com",
     "specialty": "orthopedic_surgeon", "hospital": "Memorial Hospital",
     "license_number": "MD-61038",
     "bio": "Specialist in pediatric orthopedics, scoliosis correction, and trauma surgery with advanced arthroscopic techniques."},

    # ── Oncologist ────────────────────────────────────────────────────────────
    {"name": "Dr. Daniel Kim", "email": "daniel.kim.onco@medicareapp.com",
     "specialty": "oncologist", "hospital": "Comprehensive Cancer Treatment Center",
     "license_number": "MD-47823",
     "bio": "Medical oncologist specializing in breast cancer, lung cancer, and immunotherapy clinical trials."},
    {"name": "Dr. Amara Johnson", "email": "amara.johnson.onco@medicareapp.com",
     "specialty": "oncologist", "hospital": "University Cancer Institute",
     "license_number": "MD-93041",
     "bio": "Hematologic oncologist with expertise in leukemia, lymphoma, and bone marrow transplantation."},

    # ── Endocrinologist ───────────────────────────────────────────────────────
    {"name": "Dr. Lucas Thompson", "email": "lucas.thompson.endo@medicareapp.com",
     "specialty": "endocrinologist", "hospital": "Diabetes & Endocrine Wellness Center",
     "license_number": "MD-52784",
     "bio": "Endocrinologist specializing in type 1 and type 2 diabetes management, thyroid disorders, and adrenal diseases."},
    {"name": "Dr. Mia Nakamura", "email": "mia.nakamura.endo@medicareapp.com",
     "specialty": "endocrinologist", "hospital": "City General Hospital",
     "license_number": "MD-38612",
     "bio": "Expert in metabolic disorders, PCOS, pituitary tumors, and osteoporosis management."},

    # ── Nephrologist ──────────────────────────────────────────────────────────
    {"name": "Dr. Aaron Brooks", "email": "aaron.brooks.nephro@medicareapp.com",
     "specialty": "nephrologist", "hospital": "Kidney Care & Dialysis Center",
     "license_number": "MD-79203",
     "bio": "Nephrologist with 13 years of experience in chronic kidney disease, dialysis management, and kidney transplant care."},
    {"name": "Dr. Zara Ali", "email": "zara.ali.nephro@medicareapp.com",
     "specialty": "nephrologist", "hospital": "Regional Medical Center",
     "license_number": "MD-46531",
     "bio": "Specialist in glomerulonephritis, hypertensive nephropathy, and acute kidney injury management."},

    # ── Pulmonologist ─────────────────────────────────────────────────────────
    {"name": "Dr. Henry Foster", "email": "henry.foster.pulmo@medicareapp.com",
     "specialty": "pulmonologist", "hospital": "Respiratory Health Institute",
     "license_number": "MD-68924",
     "bio": "Pulmonologist specializing in asthma, COPD, sleep apnea, and interventional bronchoscopy."},
    {"name": "Dr. Ingrid Andersen", "email": "ingrid.andersen.pulmo@medicareapp.com",
     "specialty": "pulmonologist", "hospital": "University Hospital",
     "license_number": "MD-31749",
     "bio": "Expert in lung fibrosis, pulmonary hypertension, and critical care respiratory management."},

    # ── Gastroenterologist ────────────────────────────────────────────────────
    {"name": "Dr. Carlos Mendez", "email": "carlos.mendez.gastro@medicareapp.com",
     "specialty": "gastroenterologist", "hospital": "Digestive Health Center",
     "license_number": "MD-82047",
     "bio": "Gastroenterologist specializing in endoscopy, inflammatory bowel disease, and liver disorders."},
    {"name": "Dr. Hannah Park", "email": "hannah.park.gastro@medicareapp.com",
     "specialty": "gastroenterologist", "hospital": "St. Mary's Medical Center",
     "license_number": "MD-54318",
     "bio": "Expert in colon cancer screening, Crohn's disease, and hepatobiliary conditions with advanced endoscopic skills."},

    # ── Psychiatrist ──────────────────────────────────────────────────────────
    {"name": "Dr. David Okonkwo", "email": "david.okonkwo.psych@medicareapp.com",
     "specialty": "psychiatrist", "hospital": "Mind & Wellness Mental Health Center",
     "license_number": "MD-73801",
     "bio": "Psychiatrist with expertise in depression, anxiety disorders, bipolar disorder, and psychopharmacology."},
    {"name": "Dr. Sofia Lombardi", "email": "sofia.lombardi.psych@medicareapp.com",
     "specialty": "psychiatrist", "hospital": "University Behavioral Health Clinic",
     "license_number": "MD-49235",
     "bio": "Specialist in child and adolescent psychiatry, ADHD, autism spectrum disorders, and trauma-informed care."},

    # ── Infectious Disease Specialist ─────────────────────────────────────────
    {"name": "Dr. Benjamin Osei", "email": "benjamin.osei.inf@medicareapp.com",
     "specialty": "infectious_disease_specialist", "hospital": "City General Hospital",
     "license_number": "MD-61792",
     "bio": "Infectious disease specialist with expertise in HIV/AIDS, tuberculosis, tropical diseases, and antibiotic stewardship."},
    {"name": "Dr. Nadia Kozlov", "email": "nadia.kozlov.inf@medicareapp.com",
     "specialty": "infectious_disease_specialist", "hospital": "Regional Medical Center",
     "license_number": "MD-27483",
     "bio": "Expert in hospital-acquired infections, immunocompromised patient care, and emerging infectious diseases."},

    # ── Emergency Medicine Physician ──────────────────────────────────────────
    {"name": "Dr. Tyler Mason", "email": "tyler.mason.emerg@medicareapp.com",
     "specialty": "emergency_medicine_physician", "hospital": "City General Hospital Emergency Department",
     "license_number": "MD-88401",
     "bio": "Emergency medicine physician with 11 years of experience in trauma, resuscitation, and critical care."},
    {"name": "Dr. Yuki Tanaka", "email": "yuki.tanaka.emerg@medicareapp.com",
     "specialty": "emergency_medicine_physician", "hospital": "Memorial Hospital Emergency Department",
     "license_number": "MD-36024",
     "bio": "Specialist in pediatric emergency medicine, disaster medicine, and emergency ultrasound-guided procedures."},

    # ── Anesthesiologist ──────────────────────────────────────────────────────
    {"name": "Dr. Robert Hayes", "email": "robert.hayes.anesth@medicareapp.com",
     "specialty": "anesthesiologist", "hospital": "University Hospital",
     "license_number": "MD-57193",
     "bio": "Anesthesiologist specializing in cardiac anesthesia, regional nerve blocks, and perioperative pain management."},
    {"name": "Dr. Aaliya Mirza", "email": "aaliya.mirza.anesth@medicareapp.com",
     "specialty": "anesthesiologist", "hospital": "City Surgical Center",
     "license_number": "MD-43807",
     "bio": "Expert in obstetric anesthesia, pediatric anesthesia, and chronic pain management techniques."},

    # ── Radiologist ───────────────────────────────────────────────────────────
    {"name": "Dr. Patrick O'Brien", "email": "patrick.obrien.rad@medicareapp.com",
     "specialty": "radiologist", "hospital": "Advanced Imaging & Diagnostic Center",
     "license_number": "MD-79562",
     "bio": "Diagnostic radiologist specializing in MRI, CT, and interventional radiology with a focus on oncologic imaging."},
    {"name": "Dr. Mei Lin", "email": "mei.lin.rad@medicareapp.com",
     "specialty": "radiologist", "hospital": "University Hospital",
     "license_number": "MD-34218",
     "bio": "Neuroradiologist with expertise in brain and spine imaging, mammography, and musculoskeletal radiology."},

    # ── Pathologist ───────────────────────────────────────────────────────────
    {"name": "Dr. Gregory Stone", "email": "gregory.stone.path@medicareapp.com",
     "specialty": "pathologist", "hospital": "City General Hospital Pathology Lab",
     "license_number": "MD-60847",
     "bio": "Anatomic and clinical pathologist specializing in surgical pathology, cytology, and cancer diagnosis."},
    {"name": "Dr. Chiara Ferri", "email": "chiara.ferri.path@medicareapp.com",
     "specialty": "pathologist", "hospital": "Regional Medical Center",
     "license_number": "MD-25139",
     "bio": "Molecular pathologist with expertise in genomic testing, hematopathology, and forensic pathology."},

    # ── ENT / Otolaryngologist ────────────────────────────────────────────────
    {"name": "Dr. Jonathan Lee", "email": "jonathan.lee.ent@medicareapp.com",
     "specialty": "ent_otolaryngologist", "hospital": "Head & Neck Surgical Center",
     "license_number": "MD-94027",
     "bio": "ENT specialist with expertise in sinus disorders, hearing loss, head and neck cancer, and voice disorders."},
    {"name": "Dr. Amelia Scott", "email": "amelia.scott.ent@medicareapp.com",
     "specialty": "ent_otolaryngologist", "hospital": "Children's Medical Center",
     "license_number": "MD-51683",
     "bio": "Pediatric otolaryngologist specializing in tonsillectomy, ear tubes, and congenital airway anomalies."},

    # ── Urologist ─────────────────────────────────────────────────────────────
    {"name": "Dr. Michael Torres", "email": "michael.torres.uro@medicareapp.com",
     "specialty": "urologist", "hospital": "Urology & Men's Health Center",
     "license_number": "MD-87234",
     "bio": "Urologist specializing in prostate cancer, kidney stones, urinary incontinence, and robotic-assisted surgery."},
    {"name": "Dr. Leila Mansouri", "email": "leila.mansouri.uro@medicareapp.com",
     "specialty": "urologist", "hospital": "Regional Medical Center",
     "license_number": "MD-42896",
     "bio": "Expert in female urology, pelvic floor reconstruction, and minimally invasive urologic oncology."},

    # ── Hematologist ──────────────────────────────────────────────────────────
    {"name": "Dr. Christopher Evans", "email": "christopher.evans.hemo@medicareapp.com",
     "specialty": "hematologist", "hospital": "Blood & Bone Marrow Transplant Center",
     "license_number": "MD-73410",
     "bio": "Hematologist specializing in sickle cell disease, hemophilia, coagulation disorders, and bone marrow transplantation."},
    {"name": "Dr. Rania El-Sayed", "email": "rania.elsayed.hemo@medicareapp.com",
     "specialty": "hematologist", "hospital": "University Hospital",
     "license_number": "MD-58923",
     "bio": "Expert in anemia management, myeloproliferative disorders, and thrombotic conditions."},

    # ── Geriatrician ──────────────────────────────────────────────────────────
    {"name": "Dr. Margaret Wilson", "email": "margaret.wilson.geri@medicareapp.com",
     "specialty": "geriatrician", "hospital": "Senior Health & Wellness Center",
     "license_number": "MD-66081",
     "bio": "Geriatrician with 18 years of experience in dementia care, fall prevention, and polypharmacy management."},
    {"name": "Dr. Victor Nguyen", "email": "victor.nguyen.geri@medicareapp.com",
     "specialty": "geriatrician", "hospital": "City General Hospital",
     "license_number": "MD-39427",
     "bio": "Specialist in palliative care, frailty assessment, and comprehensive geriatric evaluation."},

    # ── Immunologist / Rheumatologist ─────────────────────────────────────────
    {"name": "Dr. Isabella Romano", "email": "isabella.romano.immuno@medicareapp.com",
     "specialty": "immunologist_rheumatologist", "hospital": "Autoimmune & Rheumatology Clinic",
     "license_number": "MD-81356",
     "bio": "Rheumatologist specializing in lupus, rheumatoid arthritis, vasculitis, and biologic therapy management."},
    {"name": "Dr. Ahmed Farouk", "email": "ahmed.farouk.immuno@medicareapp.com",
     "specialty": "immunologist_rheumatologist", "hospital": "Regional Medical Center",
     "license_number": "MD-47019",
     "bio": "Clinical immunologist with expertise in primary immunodeficiencies, allergy, and autoimmune conditions."},

    # ── Other / General Practice ──────────────────────────────────────────────
    {"name": "Dr. Thomas Adeyemi", "email": "thomas.adeyemi.gp@medicareapp.com",
     "specialty": "other", "hospital": "City Family Medicine Clinic",
     "license_number": "MD-30584",
     "bio": "General practitioner with broad expertise in preventive care, chronic disease management, and family medicine."},
    {"name": "Dr. Clara Dubois", "email": "clara.dubois.gp@medicareapp.com",
     "specialty": "other", "hospital": "Community Health Center",
     "license_number": "MD-19736",
     "bio": "Family medicine physician with a focus on rural health, telemedicine, and integrative care approaches."},
]


def api(method: str, path: str, body: dict | None = None, token: str | None = None) -> dict:
    url = f"{BASE_URL}/api{path}"
    data = json.dumps(body).encode() if body else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as e:
        body_text = e.read().decode()
        raise RuntimeError(f"HTTP {e.code} {path}: {body_text}") from e


def main():
    created = 0
    skipped = 0
    failed = 0

    print(f"Seeding {len(DOCTORS)} doctors against {BASE_URL}\n")

    for doc in DOCTORS:
        name = doc["name"]
        email = doc["email"]

        # ── 1. Register ───────────────────────────────────────────────────────
        try:
            result = api("POST", "/auth/register/", {
                "email": email,
                "name": name,
                "role": "doctor",
                "password": DEFAULT_PASSWORD,
                "password_confirm": DEFAULT_PASSWORD,
            })
            access_token = result["access"]
        except RuntimeError as e:
            if "already" in str(e).lower() or "unique" in str(e).lower() or "exist" in str(e).lower():
                print(f"  SKIP  {name} (already registered)")
                skipped += 1
                continue
            print(f"  FAIL  {name} — register error: {e}")
            failed += 1
            continue

        # ── 2. Update doctor profile ──────────────────────────────────────────
        try:
            api("PATCH", "/auth/me/doctor-profile/", {
                "specialty": doc["specialty"],
                "license_number": doc["license_number"],
                "hospital": doc["hospital"],
                "bio": doc["bio"],
            }, token=access_token)
            print(f"  OK    {name} — {doc['specialty']} @ {doc['hospital']}")
            created += 1
        except RuntimeError as e:
            print(f"  WARN  {name} registered but profile update failed: {e}")
            created += 1  # user exists, profile partial

    print(f"\nDone. Created: {created}  Skipped: {skipped}  Failed: {failed}")


if __name__ == "__main__":
    main()
