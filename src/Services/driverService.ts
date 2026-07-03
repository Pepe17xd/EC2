import api from "../api/axios";
import type {User} from "../types/user";

export const getAvailableDrivers=async ():Promise<User[]>=>{
    const response=await api.get("/drivers/available");
    return response.data;
}