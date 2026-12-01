import api from "./axios";

/** Logo URL is stored in the DB (set from the admin panel). */
export const getSettings = () => api.get("/settings");
