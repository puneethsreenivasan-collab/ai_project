import React from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import TrainerDashboard from "./TrainerDashboard.jsx";
import MentorDashboard from "./MentorDashboard.jsx";
import StudentDashboard from "./StudentDashboard.jsx";

const DashboardPage = () => {
  const { user } = useAuth();
  const role = user?.role || "Student";

  if (role === "Admin" || role === "Reporting Manager") {
    return <AdminDashboard />;
  }

  if (role === "Trainer") {
    return <TrainerDashboard />;
  }

  if (role === "Mentor" || role === "Support Mentor") {
    return <MentorDashboard />;
  }

  return <StudentDashboard />;
};

export default DashboardPage;
