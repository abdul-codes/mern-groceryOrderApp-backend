import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import connectDB from "./config/db";
import dotenv from "dotenv";
import "dotenv/config";
import MyUserRoutes from "./routes/MyUserRoutes";
import MyRestaurantRoutes from "./routes/MyRestaurantRoute";
import RestaurantRoute from "./routes/RestaurantRoute";
import { AuthRequest } from "./types";
import OrderRoute from "./routes/OrderRoute";

dotenv.config();

const port = process.env.PORT || 8000;
connectDB();

const app = express();
const corsOptions = {
  origin:
    process.env.FRONTEND_URL ||
    "https://mern-groceryorderapp-frontend.onrender.com",
};
app.use(cors(corsOptions));
// Middleware to log requests
app.use((req: AuthRequest, res: Response, next: NextFunction) => {
  console.log(`${req.method} ${req.url}`);
  console.log("Request Body:", req.body);
  next();
});

app.use(express.json());

app.get("/health", async (req: Request, res: Response) => {
  res.send({ message: "Health OK!" });
});

app.use("/api/my/user", MyUserRoutes);
app.use("/api/my/restaurant", MyRestaurantRoutes);
app.use("/api/restaurant", RestaurantRoute);
app.use("/api/order/", OrderRoute);

// Middleware to log responses
app.use((req: Request, res: Response, next: NextFunction) => {
  const oldSend = res.send;
  res.send = function (data) {
    console.log("Response Body:", data);
    res.send = oldSend;
    return res.send(data);
  };
  next();
});
app.listen(port, () => {
  console.log("Server started on port 8000");
});
