# Healthcare Assistant — Backend

Django REST API for the Healthcare Assistant mobile app.

## Tech Stack
- Django 5.2 + Django REST Framework
- PostgreSQL 16
- JWT auth via `djangorestframework-simplejwt`
- AI: Google Gemini 1.5 Flash (symptoms, OCR, image analysis, chatbot, diet)
- File storage: AWS S3

## Local Development

### Prerequisites
- Python 3.12+
- Docker + Docker Compose (for PostgreSQL)
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

### Setup

```bash
# Clone and enter the repo
cd healthcare-assistant-backend

# Create virtual environment
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy and fill environment variables
cp .env.example .env
# Edit .env with your keys

# Start PostgreSQL with Docker
docker compose up postgres -d

# Run migrations
python manage.py migrate

# Start the dev server
python manage.py runserver
```

The API will be available at `http://localhost:8000`.

## Running with Docker Compose (full stack)

```bash
cp .env.example .env   # fill in your keys
docker compose up --build
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register/` | Public | Register patient or doctor |
| POST | `/api/auth/login/` | Public | Get access + refresh tokens |
| POST | `/api/auth/logout/` | Required | Blacklist refresh token |
| POST | `/api/auth/token/refresh/` | Public | Get new access token |
| GET/PATCH | `/api/auth/me/` | Required | Own user profile |
| GET/PATCH | `/api/auth/me/patient-profile/` | Patient | Health profile |
| GET/PATCH | `/api/auth/me/doctor-profile/` | Doctor | Professional profile |

## EC2 Deployment

```bash
# On EC2 t2.micro (Amazon Linux 2023):
sudo yum install -y docker git
sudo systemctl start docker
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

git clone https://github.com/your-org/healthcare-assistant-backend.git
cd healthcare-assistant-backend
cp .env.example .env   # fill in production values, set DEBUG=False

docker-compose up -d --build

# HTTPS via Certbot (run once after DNS is pointed at EC2)
docker run --rm -v certbot_certs:/etc/letsencrypt -v certbot_www:/var/www/certbot \
  certbot/certbot certonly --webroot -w /var/www/certbot -d your-domain.com
# Then uncomment the HTTPS server block in nginx.conf and restart nginx
docker-compose restart nginx
```

## Running Tests

```bash
pip install pytest pytest-django
pytest --tb=short
```
