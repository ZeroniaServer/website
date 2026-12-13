import React from "react";
import ReactDOM from "react-dom/client";
import "./app.css";
import "./components/ui/controls.css";
import Navbar from "./components/navbar";
import Footer from "./components/footer";
import { useRoute } from "./lib/router";
import PageRouter from "./components/page-router";

function App() {
  const slug = useRoute();
  return (
    <>
      <Navbar />
      <PageRouter slug={slug} />
      <Footer />
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
