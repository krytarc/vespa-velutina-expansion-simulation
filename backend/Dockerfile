FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc make libc6-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install runtime dependencies first so code edits reuse Docker layer cache
RUN pip install --no-cache-dir \
    "numpy>=2.0" \
    "fastapi>=0.115" \
    "uvicorn[standard]>=0.32" \
    "pydantic>=2.9" \
    "streamlit>=1.40" \
    "plotly>=5.24" \
    "pandas>=2.2" \
    "hatchling"

COPY pyproject.toml ./
COPY engine ./engine
COPY src ./src
COPY genetic ./genetic
COPY backend ./backend

# Compile native C11 simulation & fitness engine inside container
RUN make -C /app/engine && pip install --no-cache-dir --no-deps --no-build-isolation .

ENV VESPA_ENGINE_LIB=/app/engine/build/libvespa_engine.so
ENV VESPA_CLEAN_DB=/app/data
ENV VESPA_RESULTS_DB=/app/data/vespa_results.sqlite

EXPOSE 8000 8501

CMD ["uvicorn", "backend.app:app", "--host", "0.0.0.0", "--port", "8000"]
