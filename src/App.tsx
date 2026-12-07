import { useCallback, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { TabBar, Wordmark, IconDefs, type Route } from "./components";
import Splash from "./screens/Splash";
import Welcome from "./screens/Welcome";
import Signup from "./screens/Signup";
import Login from "./screens/Login";
import Onboarding, { type Profile as ProfileData } from "./screens/Onboarding";
import Hello from "./screens/Hello";
import Home from "./screens/Home";
import Pro from "./screens/Pro";
import Search from "./screens/Search";
import Record from "./screens/Record";
import Summary from "./screens/Summary";
import Timeline from "./screens/Timeline";
import Profile from "./screens/Profile";
import AddActivity from "./screens/AddActivity";
import EditGoal, { currentGoal } from "./screens/EditGoal";
import Schedule from "./screens/Schedule";
import { useHomeStyle } from "./homeStyle";

const screens: { id: Route; name: string; note: string }[] = [
  { id: "splash", name: "Splash", note: "Launch" },
  { id: "welcome", name: "Welcome", note: "First open" },
  { id: "login", name: "Log in", note: "Returning member" },
  { id: "signup", name: "Sign up", note: "You, phone, OTP" },
  { id: "onboarding", name: "Onboarding", note: "5 steps + goal card" },
  { id: "hello", name: "Hello", note: "Goal created" },
  { id: "pro", name: "Ennoo Pro", note: "Plans and trial" },
  { id: "home", name: "Home", note: "Goal and week" },
  { id: "editgoal", name: "Edit goal", note: "Change your goal" },
  { id: "schedule", name: "Schedule", note: "Plan a session" },
  { id: "search", name: "Search", note: "Find anything" },
  { id: "record", name: "Record", note: "Live tracking" },
  { id: "manual", name: "Add activity", note: "Log one by hand" },
  { id: "summary", name: "Activity", note: "After a session" },
  { id: "timeline", name: "Timeline", note: "History" },
  { id: "profile", name: "Profile", note: "You" },
];
const withTabs: Route[] = ["home", "search", "timeline", "profile"];

export default function App() {
  // #onboarding-3 opens a specific onboarding step (handy for review links)
  const [obStep] = useState(() => Math.max(0, Number(location.hash.match(/onboarding-(\d)/)?.[1] ?? 1) - 1));
  // Every load starts on the splash. A screen in the URL (e.g. #home) is where the splash hands off to.
  const [after] = useState<Route>(() => {
    const h = location.hash.slice(1).replace(/-\d$/, "") as Route;
    return screens.some((s) => s.id === h) && h !== "splash" ? h : "welcome";
  });
  const [route, setRoute] = useState<Route>("splash");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [firstName, setFirstName] = useState("");
  const [homeStyle, setHomeStyle] = useHomeStyle();
  // a goal changed on the Edit goal page; Home shows it in place of the one it started with
  const [edited, setEdited] = useState<ProfileData | null>(null);
  const go = useCallback((r: Route) => { setRoute(r); history.replaceState(null, "", `#${r}`); }, []);
  const [handedOff, setHandedOff] = useState(false);
  const leaveSplash = useCallback((r: Route) => {
    // first splash goes to the deep-linked screen; any later splash (from the screen list) goes to Welcome
    go(handedOff ? r : after);
    setHandedOff(true);
  }, [go, after, handedOff]);

  const view = {
    splash: <Splash go={leaveSplash} />,
    welcome: <Welcome go={go} />,
    login: <Login go={go} />,
    signup: <Signup go={go} onName={setFirstName} />,
    onboarding: <Onboarding go={go} name={firstName} initialStep={obStep} onDone={(p) => { setProfile(p); go("hello"); }} />,
    hello: <Hello go={go} profile={profile} />,
    pro: <Pro go={go} />,
    home: <Home go={go} profile={profile} edited={edited} look={homeStyle} />,
    schedule: <Schedule go={go} />,
    editgoal: <EditGoal go={go} initial={edited ?? currentGoal(profile)} onSave={setEdited} />,
    search: <Search go={go} />,
    record: <Record go={go} />,
    manual: <AddActivity go={go} />,
    summary: <Summary go={go} />,
    timeline: <Timeline go={go} />,
    profile: <Profile go={go} profile={profile} homeStyle={homeStyle} onHomeStyle={setHomeStyle} />,
  }[route];

  return (
    <MotionConfig reducedMotion="user">
      <IconDefs />
      <main className="stage">
        <aside className="stage-side">
          <Wordmark width={132} />
          <p>Interactive prototype. Tap through the phone, or jump to any screen. Finishing onboarding shows Home as a new member; "I already have an account" shows a returning one.</p>
          <nav className="screen-list" aria-label="Screens">
            {screens.map((s) => (
              <button key={s.id} aria-current={route === s.id} onClick={() => { if (s.id === "home") setProfile(null); go(s.id); }}>
                <span>{s.name}</span><span>{s.note}</span>
              </button>
            ))}
          </nav>
        </aside>
        <div className="phone">
          <div className="screen">
            <div className="island" aria-hidden />
            <AnimatePresence mode="popLayout">
              <motion.div key={route} style={{ position: "absolute", inset: 0 }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
                {view}
              </motion.div>
            </AnimatePresence>
            {withTabs.includes(route) && <TabBar route={route} go={go} />}
          </div>
        </div>
      </main>
    </MotionConfig>
  );
}
