import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import AnimatedBackground from "./components/AnimatedBackground";
import Home from "./pages/Home";
import Meetings from "./pages/Meetings";
import NewMeeting from "./pages/NewMeeting";
import MeetingDetail from "./pages/MeetingDetail";
import Recommendations from "./pages/Recommendations";
import NewRecommendation from "./pages/NewRecommendation";
import RecommendationDetail from "./pages/RecommendationDetail";
import Ideas from "./pages/Ideas";
import Archive from "./pages/Archive";
import Stats from "./pages/Stats";
import Profile from "./pages/Profile";
import Members from "./pages/Members";
import Tasks from "./pages/Tasks";
import MyTasks from "./pages/MyTasks";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/meetings" component={Meetings} />
      <Route path="/meetings/new" component={NewMeeting} />
      <Route path="/meetings/:id/edit" component={NewMeeting} />
      <Route path="/meetings/:id" component={MeetingDetail} />
      <Route path="/recommendations" component={Recommendations} />
      <Route path="/recommendations/new" component={NewRecommendation} />
      <Route path="/recommendations/:id" component={RecommendationDetail} />
      <Route path="/ideas" component={Ideas} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/my-tasks" component={MyTasks} />
      <Route path="/my-tasks/:assignee" component={MyTasks} />
      <Route path="/archive" component={Archive} />
      <Route path="/stats" component={Stats} />
      <Route path="/profile" component={Profile} />
      <Route path="/members" component={Members} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster position="top-center" richColors />
          {/* Global animated background — visible on ALL pages */}
          <AnimatedBackground />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
