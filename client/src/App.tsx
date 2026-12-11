import { createBrowserRouter, RouterProvider } from "react-router";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { LoginPage } from "./pages/LoginPage";
import { EmployeesPage } from "./pages/EmployeesPage";
import { ApplyPage } from "./pages/ApplyPage";
import { ApprovalsPage } from "./pages/ApprovalsPage";
import { AuditLogPage } from "./pages/AuditLogPage";
import { MyRequestsPage } from "./pages/MyRequestsPage";
import { BalancesPage } from "./pages/BalancesPage";

import SchedulePage from "./pages/SchedulePage";
import "./css/index.css";
import {RequireLogin} from "@/RequireLogin.tsx";
import { PolicyPage } from "./pages/PolicyPage";
import {HolidaysPage} from "@/pages/HolidaysPage.tsx";
import { TeamCalendarPage } from "./pages/TeamCalendarPage.tsx";
import RulesPage from "@/pages/RulePage.tsx";


//All routes in the app. Pages that need a login go inside RequireLogin
const router = createBrowserRouter([
    {
        path: "/",
        element: <Layout />,
        children: [
            { path: "login", element: <LoginPage /> },
            {
                element: <RequireLogin />,
                children: [
                    { index: true, element: <HomePage /> },

                    { path: "apply", element: <ApplyPage /> },

                    { path: "users/:userId/schedule", element: <SchedulePage /> },

                    { path: "employees", element: <EmployeesPage /> },

                    { path: "balances", element: <BalancesPage /> },
                    
                    { path: "approvals", element: <ApprovalsPage /> },

                    { path: "activity-log", element: <AuditLogPage /> },
                    
                    { path: "my-requests", element: <MyRequestsPage />},

                    { path: "team-calendar", element: <TeamCalendarPage /> },

                    { path: "rules", element: <RulesPage /> },

                    { path: "policy", element: <PolicyPage /> },

                    { path: "holidays", element: <HolidaysPage /> },

                ],
            },
            { path: "*", element: <NotFoundPage /> },
        ],
    },
]);

export function App() {
    return <RouterProvider router={router} />;
}

export default App;