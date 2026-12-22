export type Coordinate = {
  latitude: number;
  longitude: number;
};

export type Directions = {
  points: Coordinate[];
  distance: string;
  duration: string;
};

export async function getDirections(origin: Coordinate, destination: Coordinate): Promise<Directions> {
  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  if (!apiKey) throw new Error('Google Maps directions are not configured.');

  const params = new URLSearchParams({
    origin: `${origin.latitude},${origin.longitude}`,
    destination: `${destination.latitude},${destination.longitude}`,
    mode: 'driving',
    key: apiKey,
  });
  const response = await fetch(`https://maps.googleapis.com/maps/api/directions/json?${params.toString()}`);
  const json = await response.json() as {
    status: string;
    error_message?: string;
    routes?: {
      overview_polyline: { points: string };
      legs: { distance: { text: string }; duration: { text: string } }[];
    }[];
  };

  if (!response.ok || json.status !== 'OK' || !json.routes?.[0]) {
    throw new Error(json.error_message || 'Directions could not be found.');
  }

  const route = json.routes[0];
  return {
    points: decodePolyline(route.overview_polyline.points),
    distance: route.legs[0]?.distance.text ?? '',
    duration: route.legs[0]?.duration.text ?? '',
  };
}

function decodePolyline(encoded: string): Coordinate[] {
  const points: Coordinate[] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    latitude += result & 1 ? ~(result >> 1) : result >> 1;

    result = 0;
    shift = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    longitude += result & 1 ? ~(result >> 1) : result >> 1;

    points.push({ latitude: latitude / 1e5, longitude: longitude / 1e5 });
  }

  return points;
}
