from fastapi import APIRouter
import httpx

router = APIRouter(prefix="/api/geo", tags=["geo"])

# Default fallback (New York) used if IP lookup fails
DEFAULT_GEO = {"city": "New York", "country": "US", "latitude": 40.7128, "longitude": -74.0060}

@router.get("/ip/current")
async def get_current_location():
    """Resolve user location by IP, with a safe fallback so it never 500s."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            # Try a reliable, keyless IP service
            response = await client.get("http://ip-api.com/json/?fields=status,city,country,latitude,longitude")
            response.raise_for_status()
            data = response.json()
            if data.get("status") == "success" and data.get("latitude"):
                return {
                    "city": data.get("city", "Unknown"),
                    "country": data.get("country", "Unknown"),
                    "latitude": data["latitude"],
                    "longitude": data["longitude"],
                }
    except Exception as e:
        print("⚠️ Geo IP lookup failed, using fallback:", e)

    # Fallback — guarantees a 200 response, no 500
    return DEFAULT_GEO
