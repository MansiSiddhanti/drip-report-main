# FarmBuddy: Smart Farming & IoT Irrigation Decision Support

React + Vite + Tailwind/shadcn frontend (`drip-report-main/`), FastAPI + scikit-learn backend (`farmbuddy-backend/`), Supabase for auth and data.

## Run locally

**Backend** (port 8000)
```bash
cd farmbuddy-backend
python3 -m venv .venv && source .venv/bin/activate
pip install fastapi "uvicorn[standard]" pydantic requests joblib scikit-learn pandas python-dotenv
cp .env.example .env              # add OPENWEATHER_API_KEY
python ml/train_model.py          # (re)train the crop model
uvicorn app.main:app --reload --port 8000
```
API docs: http://127.0.0.1:8000/docs · health: `/api/health`

**Frontend** (port 8080)
```bash
cd drip-report-main
npm install
cp .env.example .env              # fill in Supabase URL + anon key
npm run dev
```

## Setting up Supabase (required for login and data)
1. Create a free project at https://supabase.com.
2. SQL Editor → paste and run `supabase/migrations/20260121061129_*.sql` (creates all tables, RLS policies, realtime and the signup trigger).
3. Project Settings → API: copy the URL and the anon key into `drip-report-main/.env`.
4. Authentication → Providers → Email: disable "Confirm email" for quick local testing (optional).

## Data sources
| Data | Source |
|---|---|
| Weather, forecast, rain outlook | Live, OpenWeatherMap via backend (cached 10 min) |
| Soil moisture, tank level | **Simulated** by the in-app sensor simulator (labelled in the UI). Set `VITE_SENSOR_MODE=hardware` when a device writes to `sensor_readings`. A device can validate payloads at `POST /api/sensor/`. |
| Irrigation decision | Rule-based engine, `POST /api/irrigation/` |
| Crop recommendation | Random Forest, `POST /api/crop/recommend` (probabilities + model metadata) |
| Water usage | Estimated: run time × 10 L/min (no flow meter) |

## Known limitations
- The crop model's dataset (`data/crop_data.csv`) has only 4 rows; predictions are indicative. Add labelled rows and rerun `ml/train_model.py`. Accuracy is reported automatically once there are ≥ 50 rows.
- Automatic mode runs in the browser: it acts only while FarmBuddy is open.
- SMS/email alerts need a gateway and are shown as unavailable.
