import {
    createContext,
    useContext,
    useState,
    useCallback
} from "react";

import { Snackbar, Alert } from "@mui/material";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {

    const [notification, setNotification] = useState({
        open: false,
        message: "",
        severity: "info"
    });

    const notify = useCallback((message, severity = "info") => {
        setNotification({
            open: true,
            message,
            severity
        });
    }, []);

    const handleClose = (event, reason) => {
        if (reason === "clickaway") return;

        setNotification((previous) => ({
            ...previous,
            open: false
        }));
    };

    return (
        <NotificationContext.Provider value={notify}>

            {children}

            <Snackbar
                open={notification.open}
                autoHideDuration={5000}
                onClose={handleClose}
                anchorOrigin={{
                    vertical: "top",
                    horizontal: "right"
                }}
                sx={{
                    zIndex: (theme) =>
                        theme.zIndex.snackbar,
                    top: {
                        xs: "80px",
                        sm: "80px"
                    }
                }}
            >
                <Alert
                    onClose={handleClose}
                    severity={notification.severity}
                    variant="filled"
                    sx={{
                        width: "100%",
                        borderRadius: 2,
                        boxShadow:
                            "0px 8px 24px rgba(0,0,0,0.15)"
                    }}
                >
                    {notification.message}
                </Alert>
            </Snackbar>

        </NotificationContext.Provider>
    );
}

export function useNotification() {

    const context = useContext(NotificationContext);

    if (!context) {
        throw new Error(
            "useNotification requiere NotificationProvider"
        );
    }

    return context;
}