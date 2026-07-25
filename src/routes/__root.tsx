import { createRootRoute, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { MainLayout } from "@/components/template/MainLayout";
import * as api from "@/lib/api";

function RootComponent() {
  useEffect(() => {
    api
      .echo("IPC test from frontend")
      .then((v) => {
        console.log("Echo response:", v);
      })
      .catch((e) => {
        console.error("Echo FAILED — IPC may be broken:", e);
      });
  }, []);

  return (
    <MainLayout>
      <Outlet />
    </MainLayout>
  );
}

export const Route = createRootRoute({
  component: RootComponent,
});
