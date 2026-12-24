from fastapi import APIRouter, Request
import httpx

router = APIRouter(prefix="/api/geo", tags=["geo"])

DEFAULT_GEO = {
    "city": "Denver",
    "region_code": "CO",
    "country": "United States",
    "latitude": 39.7392,
    "longitude": -104.9903,
}

def _extract_client_ip(request: Request) -> str:
    xff = (request.headers.get("x-forwarded-for") or "").strip()
    if xff:
        first_ip = xff.split(",")[0].strip()
        if first_ip and not first_ip.startswith(("10.", "127.", "172.", "192.168.", "100.64.")):
            return first_ip
    real_ip = (request.headers.get("x-real-ip") or "").strip()
    if real_ip and not real_ip.startswith(("10.", "127.", "172.", "192.168.", "100.64.")):
        return real_ip
    return ""

@router.get("/ip/current")
async def get_current_location(request: Request):
    """Resolve visitor location from X-Forwarded-For IP behind Railway's reverse proxy."""
    client_ip = _extract_client_ip(request)
    target = f"http://ip-api.com{client_ip}" if client_ip else "http://ip-api.com"
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(
                target,
                params={"fields": "status,city,region,regionName,country,lat,lon"},
            )
            response.raise_for_status()
            data = response.json()
            if data.get("status") == "success" and data.get("lat") is not None:
                return {
                    "city": data.get("city") or "Denver",
                    "region_code": data.get("region") or "",
                    "region": data.get("regionName") or "",
                    "country": data.get("country") or "United States",
                    "latitude": float(data["lat"]),
                    "longitude": float(data["lon"]),
                }
    except Exception as e:
        print("⚠️ Geo IP lookup failed, using fallback:", e)

    return DEFAULT_GEO
