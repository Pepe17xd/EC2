import axios from "axios";

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data?.error === "string") {
      return data.error;
    }

    if (data && typeof data === "object") {
      return Object.values(data).join(". ");
    }
  }

  return "No se pudo completar la operacion.";
}
