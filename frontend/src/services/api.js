const API_BASE_URL = "http://localhost:5000/api";

const DEVICE_TOKEN_KEY = "moneytrack_device_token";
const DEVICE_ID_KEY = "moneytrack_device_id";

// Register this browser as a device
export async function registerDevice() {
  try {
    // Check whether this browser already has a device token
    const existingToken = localStorage.getItem(DEVICE_TOKEN_KEY);
    const existingDeviceId = localStorage.getItem(DEVICE_ID_KEY);

    if (existingToken && existingDeviceId) {
      return {
        deviceToken: existingToken,
        deviceId: existingDeviceId,
      };
    }

    // Register a new device
    const response = await fetch(
      `${API_BASE_URL}/devices/register`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Device registration failed");
    }

    // Save device credentials in this browser
    localStorage.setItem(DEVICE_TOKEN_KEY, data.deviceToken);
    localStorage.setItem(DEVICE_ID_KEY, data.deviceId);

    return {
      deviceToken: data.deviceToken,
      deviceId: data.deviceId,
    };
  } catch (error) {
    console.error("Device registration error:", error);
    throw error;
  }
}

// Send requests to the backend
export async function apiRequest(endpoint, options = {}) {
  const credentials = await registerDevice();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${credentials.deviceToken}`,
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Backend request failed");
  }

  return data;
}