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
import { BrowseList, BrowseItem } from "./screens/Browse";
import EditProfile from "./screens/EditProfile";
import MyGear from "./screens/MyGear";
import Achievements from "./screens/Achievements";
import Help from "./screens/Help";
import CelebratePage from "./screens/Celebrate";
import Search from "./screens/Search";
import Record from "./screens/Record";
import Summary from "./screens/Summary";
import Timeline from "./screens/Timeline";
import Profile from "./screens/Profile";
import AddActivity from "./screens/AddActivity";
import EditGoal, { currentGoal } from "./screens/EditGoal";
import Schedule from "./screens/Schedule";
import { GoalsPage, LocationsPage } from "./screens/Goals";
import { addGoal, updateGoal, removeGoal, getGoal, editingGoalId, useGoals } from "./goals";
import { byId, type OtherGoal } from "./data";
import { goalText, goalSentence } from "./metrics";
import { defaultGoal, verbOf, goalPhoto } from "./screens/Onboarding";
import PlansPage from "./screens/Plans";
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
  { id: "goals", name: "Your goals", note: "Every goal" },
  { id: "locations", name: "Your locations", note: "Every place" },
  { id: "search", name: "Search", note: "Find anything" },
  { id: "browse", name: "Browse list", note: "A category" },
  { id: "browseitem", name: "Browse item", note: "Overview, records" },
  { id: "record", name: "Record", note: "Live tracking" },
  { id: "manual", name: "Add activity", note: "Log one by hand" },
  { id: "summary", name: "Activity", note: "After a session" },
  { id: "timeline", name: "Timeline", note: "History" },
  { id: "profile", name: "Profile", note: "You" },
  { id: "editprofile", name: "Edit profile", note: "Name, photo, place" },
  { id: "mygear", name: "My gear", note: "Shoes, bikes and more" },
  { id: "achievements", name: "Achievements", note: "Completed goals" },
  { id: "help", name: "Help and feedback", note: "Questions, notes" },
  { id: "celebrate", name: "Share a milestone", note: "Journey card" },
];
const withTabs: Route[] = ["home", "search", "timeline", "profile"];

/* A fresh goal to start the New goal page from: a run over distance, three months out */
/* a goal as the Edit goal page holds it, and back as one of the other goals */
function profileOf(g: OtherGoal): ProfileData {
  const due = new Date(g.due);
  return { name: "", activity: g.activity, goal: { ...g.goal }, target: g.target, current: g.current, unit: g.unit, due: g.due, motto: "", photo: g.img,
    daysLeft: isNaN(due.getTime()) ? 30 : Math.max(1, Math.ceil((due.getTime() - Date.now()) / 864e5)) };
}
function otherOf(p: ProfileData, title?: string): Omit<OtherGoal, "id"> {
  return { activity: p.activity, title: title ?? goalSentence(p.goal, verbOf(byId(p.activity))), current: p.current, target: p.target, unit: p.unit, due: p.due,
    img: p.photo ?? goalPhoto(p.activity).src, goal: { metric: p.goal.metric, target: p.goal.target, current: p.goal.current, unit: p.goal.unit } };
}

function newGoalDraft(): ProfileData {
  const due = new Date(); due.setMonth(due.getMonth() + 3);
  const goal = { ...defaultGoal(byId("run"), "distance"), current: 0 };
  return { name: "", activity: "run", goal, target: goal.target, current: 0, unit: goal.unit, due: due.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), daysLeft: 91, motto: "" };
}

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
  useGoals(); // re-render when goals change
  const primaryNow = edited ?? currentGoal(profile);
  const otherEditing = getGoal(editingGoalId());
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
    goals: <GoalsPage go={go} primary={{ id: "primary", ...otherOf(primaryNow, `${byId(primaryNow.activity).name} ${goalText(primaryNow.goal)}`) }} />,
    plans: <PlansPage go={go} />,
    goaledit: otherEditing ? (
      <EditGoal key={otherEditing.id} go={go} initial={profileOf(otherEditing)} back="home"
        onSave={(p) => updateGoal(otherEditing.id, otherOf(p, p.goal.target === otherEditing.goal.target && p.goal.metric === otherEditing.goal.metric && p.activity === otherEditing.activity ? otherEditing.title : undefined))}
        onDelete={() => { removeGoal(otherEditing.id); go("home"); }}
        onMakePrimary={(p) => { addGoal(otherOf(primaryNow, `${byId(primaryNow.activity).name} ${goalText(primaryNow.goal)}`)); removeGoal(otherEditing.id); setEdited({ ...p, name: primaryNow.name, motto: primaryNow.motto }); go("home"); }} />
    ) : <Home go={go} profile={profile} edited={edited} look={homeStyle} />,
    locations: <LocationsPage go={go} />,
    newgoal: <EditGoal key="new" go={go} newGoal initial={newGoalDraft()}
      onSave={(p) => addGoal(otherOf(p))} />,
    editgoal: <EditGoal go={go} initial={edited ?? currentGoal(profile)} onSave={setEdited} />,
    search: <Search go={go} />,
    browse: <BrowseList go={go} />,
    browseitem: <BrowseItem go={go} />,
    editprofile: <EditProfile go={go} />,
    mygear: <MyGear go={go} />,
    achievements: <Achievements go={go} />,
    help: <Help go={go} />,
    celebrate: <CelebratePage go={go} />,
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
