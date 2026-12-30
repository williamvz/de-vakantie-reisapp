FROM ghcr.io/home-assistant/base-python:3.14-alpine3.24
COPY server /app/server
COPY web /app/web
ENV PYTHONUNBUFFERED=1 DATA_DIR=/data
CMD ["python3", "/app/server/app.py"]
