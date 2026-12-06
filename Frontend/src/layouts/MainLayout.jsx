import { useState, useEffect } from "react";
import { Box, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Outlet, useLocation } from "react-router-dom";

import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

import {
    DRAWER_WIDTH,
    NAVBAR_HEIGHT
} from "./layoutConfig";

export default function MainLayout() {

    const [mobileOpen, setMobileOpen] = useState(false);

    const theme = useTheme();
    const location = useLocation();

    const isDesktop = useMediaQuery(
        theme.breakpoints.up("md")
    );

    const handleDrawerToggle = () => {
        setMobileOpen((previous) => !previous);
    };

    const handleDrawerClose = () => {
        setMobileOpen(false);
    };

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname, isDesktop]);

    return (
        <Box
            sx={{
                display: "flex",
                minHeight: "100dvh",
                backgroundColor: "#f8fafc"
            }}
        >
            <Navbar
                onMenuClick={handleDrawerToggle}
                mobileOpen={mobileOpen}
            />

            <Sidebar
                mobileOpen={mobileOpen}
                onClose={handleDrawerClose}
            />

            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    minWidth: 0,
                    width: {
                        xs: "100%",
                        md: `calc(100% - ${DRAWER_WIDTH}px)`
                    },
                    boxSizing: "border-box",
                    pt: `calc(${NAVBAR_HEIGHT}px + 20px)`,
                    px: { xs: 1.5, sm: 2, md: 3 },
                    pb: 3,
                    minHeight: "100dvh"
                }}
            >
                <Outlet />
            </Box>
        </Box>
    );
}