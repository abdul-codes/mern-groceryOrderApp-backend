import { NextFunction, Request, Response } from "express";
import { auth } from "express-oauth2-jwt-bearer";
import jwt from "jsonwebtoken"
import User from "../models/user";

declare global {
    namespace Express {
        interface Requset {
            userId: string,
            auth0Id: string
        }
    }
}
interface AuthRequest extends Request {
    auth0Id?: string;
    userId?: string;
}

export const jwtCheck = auth({
    audience: process.env.AUTH0_AUDIENCE,
    issuerBaseURL: process.env.AUTH0_ISSUER_BASE_URL,
    tokenSigningAlg: 'RS256',
});


export const jwtParse = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { authorization } = req.headers

    if (!authorization || !authorization.startsWith("Bearer")) {

        return res.status(401).json({ message: "You are not Unauthorized" });
    }
    // authorization contains bearer and 73777374743444434, 
    //so splilt first and get the token as the index 1
    const token = authorization.split(" ")[1]
    try {
        const decoded = jwt.decode(token) as jwt.JwtPayload
        const auth0Id = decoded.sub
        // just added
        if (!auth0Id) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const user = await User.findOne({ auth0Id })
        if (!user) {
            console.log("NO user ");
            return res.sendStatus(401).json({ message: "User not found" })
        }
        req.auth0Id = auth0Id as string
        req.userId = user._id.toString()
        next()
    } catch (error) {
       return res.status(401).json("Jwt parse unauthrorized")
    }
}