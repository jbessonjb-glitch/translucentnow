FROM python:3.11-slim

WORKDIR /app

# Copy requirements and install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN pip install --no-cache-dir "openai>=1.50.0" "aiosqlite>=0.19.0"

# Copy the rest of the backend code
COPY . .

# Create the static directory that the app expects at startup
RUN mkdir -p /app/static

# Start the FastAPI app
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
