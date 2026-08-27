import { Routes, Route, useParams, Navigate } from "react-router-dom";
import LearnHomePage from "./pages/LearnHomePage/index.jsx";
import TutorialPage from "./pages/TutorialPage/index.jsx";
import LessonPage from "./pages/LessonPage/index.jsx";
import ExamplesPage from "./pages/ExamplesPage/index.jsx";
import ReferencePage from "./pages/ReferencePage/index.jsx";
import ExercisesPage from "./pages/ExercisesPage/index.jsx";
import QuizPage from "./pages/QuizPage/index.jsx";
import ChatWidget from "./components/ChatWidget/index.jsx";
import DashboardPage from "./pages/Dashboard/DashboardPage";
import MyProgressPage from "./pages/Dashboard/MyProgressPage";
import LeaguePage from "./pages/Dashboard/LeaguePage";
import BookmarksPage from "./pages/Dashboard/BookmarksPage";
import CertificatesPage from "./pages/Dashboard/CertificatesPage";
import ProfilePage from "./pages/Dashboard/ProfilePage";
import PlaygroundPage from "./pages/PlaygroundPage/index.jsx";
import PublicProfilePage from "./pages/PublicProfile.jsx";

function TutorialRoute() {
  const { slug } = useParams();
  return <TutorialPage key={slug} />;
}

function LessonRoute() {
  const { slug, lessonSlug } = useParams();
  return <LessonPage key={`${slug}/${lessonSlug}`} />;
}

function ExamplesRoute() {
  const { slug } = useParams();
  return <ExamplesPage key={slug} />;
}

function ReferenceRoute() {
  const { slug } = useParams();
  return <ReferencePage key={slug} />;
}

function ExercisesRoute() {
  const { slug } = useParams();
  return <ExercisesPage key={slug} />;
}

function QuizRoute() {
  const { slug } = useParams();
  return <QuizPage key={slug} />;
}

// Guard: hanya user yang sudah login bisa akses dashboard.
function requireAuth() {
  try {
    return JSON.parse(localStorage.getItem("codelearn_user") || "null");
  } catch {
    return null;
  }
}

function DashboardRoute({ children }) {
  const user = requireAuth();
  if (!user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<LearnHomePage />} />
        <Route path="/learn/:slug" element={<TutorialRoute />} />
        <Route path="/learn/:slug/home" element={<TutorialRoute />} />
        <Route path="/learn/:slug/:lessonSlug" element={<LessonRoute />} />
        <Route path="/learn/:slug/examples" element={<ExamplesRoute />} />
        <Route path="/learn/:slug/reference" element={<ReferenceRoute />} />
        <Route path="/learn/:slug/reference/:refSlug" element={<ReferenceRoute />} />
        <Route path="/learn/:slug/exercises" element={<ExercisesRoute />} />
        <Route path="/learn/:slug/quiz" element={<QuizRoute />} />
        <Route path="/playground" element={<PlaygroundPage />} />
        <Route
          path="/dashboard"
          element={
            <DashboardRoute>
              <DashboardPage />
            </DashboardRoute>
          }
        />
        <Route
          path="/dashboard/progress"
          element={
            <DashboardRoute>
              <MyProgressPage />
            </DashboardRoute>
          }
        />
        <Route
          path="/dashboard/league"
          element={
            <DashboardRoute>
              <LeaguePage />
            </DashboardRoute>
          }
        />
        <Route
          path="/dashboard/bookmarks"
          element={
            <DashboardRoute>
              <BookmarksPage />
            </DashboardRoute>
          }
        />
        <Route
          path="/dashboard/certificates"
          element={
            <DashboardRoute>
              <CertificatesPage />
            </DashboardRoute>
          }
        />
        <Route
          path="/dashboard/profile"
          element={
            <DashboardRoute>
              <ProfilePage />
            </DashboardRoute>
          }
        />
        <Route path="/u/:nickname" element={<PublicProfilePage />} />
      </Routes>
      <ChatWidget />
    </>
  );
}
