import React from "react";
import ReactDOM from "react-dom/client";

import { BrowserRouter } from "react-router-dom";
import { CssBaseline } from "@mui/material";

import AppRouter from "./router/AppRouter";

import { NotificationProvider } from "./contexts/NotificationContext";

ReactDOM.createRoot(
    document.getElementById("root")
).render(
    <React.StrictMode>

        <CssBaseline />

        <BrowserRouter>

            <NotificationProvider>

                <AppRouter />

            </NotificationProvider>

        </BrowserRouter>

    </React.StrictMode>
);