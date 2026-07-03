import api from "../api/axios";
import type { Trip, CreateTripRequest, RateTripRequest } from "../types/trip";

export const createTrip = async (
    data: CreateTripRequest
): Promise<Trip> => {
    const response = await api.post("/trips", data);
    return response.data;
};

export const getTrips = async (): Promise<Trip[]> => {
    const response = await api.get("/trips");
    return response.data;
};

export const getPendingTrips = async (): Promise<Trip[]> => {
    const response = await api.get("/trips/pending");
    return response.data;
};

export const getMyTrips = async (): Promise<Trip[]> => {
    const response = await api.get("/trips/my");
    return response.data;
};

export const getTripById = async (id: number): Promise<Trip> => {
    const response = await api.get(`/trips/${id}`);
    return response.data;
};

export const acceptTrip = async (id: number): Promise<Trip> => {
    const response = await api.patch(`/trips/${id}/accept`);
    return response.data;
};

export const completeTrip = async (id: number): Promise<Trip> => {
    const response = await api.patch(`/trips/${id}/complete`);
    return response.data;
};

export const rateTrip = async (
    id: number,
    data: RateTripRequest
): Promise<Trip> => {
    const response = await api.post(`/trips/${id}/rate`, data);
    return response.data;
};