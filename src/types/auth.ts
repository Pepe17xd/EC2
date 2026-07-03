export type Role="PASSANGER"|"DRIVER";

export interface LoginRequest{
    email:string;
    password:string;
}

export interface RegisterRequest{
    firstName:string,
    lastName:string,
    email:string,
    password:string,
    role: Role;
}

export interface AuthResponse{
    token:string;
}