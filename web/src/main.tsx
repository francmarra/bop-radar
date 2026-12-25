import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./theme.css";
import { makeQueryClient } from "./api/queryClient";
import { LangProvider } from "./state/lang";

const queryClient = makeQueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LangProvider>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </LangProvider>
  </StrictMode>,
);
