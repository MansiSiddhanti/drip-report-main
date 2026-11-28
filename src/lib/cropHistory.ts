/** Per-browser convenience: remember the user's last crop recommendation. */
export interface LastCrop {
  crop: string;
  confidence: number;
  at: string;
}

const key = (uid: string) => `farmbuddy:last-crop:${uid}`;

export function readLastCrop(uid: string): LastCrop | null {
  try {
    const raw = localStorage.getItem(key(uid));
    return raw ? (JSON.parse(raw) as LastCrop) : null;
  } catch {
    return null;
  }
}

export function saveLastCrop(uid: string, value: LastCrop) {
  try {
    localStorage.setItem(key(uid), JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}
