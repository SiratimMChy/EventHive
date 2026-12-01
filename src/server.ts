import app from "./app";
import { initDB } from "./config/db";
import config from "./config/env";

const Server = async () => {
    try {
        await initDB();
        app.listen(config.port, () => {
            console.log(); console.log(`Express server is running on port ${config.port}`);
        })
    } catch (error) {
        console.error(`DataBase connection is faild: ${error}`);
        process.exit(1);
    }
}

Server();