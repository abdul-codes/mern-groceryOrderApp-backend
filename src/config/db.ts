import mongoose from "mongoose";

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URL as string)
        console.log(`Successfully connected to mongoDB:`);
    } catch (error: any) {
        console.log(`ERROR:  ${error.message}`);
        process.exit(1)
    }
}

export default connectDB