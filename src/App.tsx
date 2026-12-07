import { Suspense } from "react";

import "./App.scss";

import HomePage from "./components/HomePage/HomePage";
import RelationshipPage from "./components/RelationshipPage/RelationshipPage";
import BoardPage from "./components/BoardPage/BoardPage";
import InvitePage from "./components/InvitePage/InvitePage";
import { useHashRoute } from "./router";

const App = () : JSX.Element => {
  const route = useHashRoute();

  return (
    <Suspense fallback="loading">
      {route.page === "home" && <HomePage></HomePage>}
      {route.page === "relationship" && <RelationshipPage id={route.id}></RelationshipPage>}
      {route.page === "board" && <BoardPage id={route.id}></BoardPage>}
      {route.page === "invite" && <InvitePage data={route.data}></InvitePage>}
    </Suspense>
  );
}

export default App;
