// declare global {
//     namespace Express {
//         interface Requset {
//             userId: string,
//             auth0Id: string
//         }
//     }
// }

// export interface AuthRequest extends Request {
//     auth0Id?: string;
//     userId?: string;
// }
// In your types.ts file
import { Request } from 'express';
interface UserRequestBody {
    name: string;
    addressLine1: string;
    country: string;
    city: string;
}

export interface AuthRequest extends Request {
    userId: string;
    auth0Id: string;
}
// export interface AuthRequest extends Request {
//     userId: string;
//     auth0Id: string;
//     body: UserRequestBody
// }
    //  {
    //     name?: string;
    //     addressLine1?: string;
    //     country?: string;
    //     city?: string;
    //     [key: string]: any;  // This allows for other properties
    // };