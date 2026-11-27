import { Pool } from "pg";
import config from "./env";

export const pool = new Pool({
    connectionString: config.connection_string,
});


export const initDB = async () => {
    try {
      


    } catch (error) {
        console.log(error);
    }
}