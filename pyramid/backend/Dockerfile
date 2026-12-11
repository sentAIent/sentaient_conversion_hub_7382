FROM python:3.12-slim

WORKDIR /app
COPY pyramid/backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt || true

COPY pyramid/backend/ ./backend/
WORKDIR /app/backend

ENV PYTHONUNBUFFERED=1
EXPOSE 8085

CMD ["python3", "start_server.py", "--host", "0.0.0.0"]
