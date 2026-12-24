import { resources } from "../config/i18/i18";

declare module "i18next" {
  interface CustomTypeOptions {
    resources: (typeof resources)["en"];
    defaultNS: "translation";
  }
}