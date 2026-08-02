import "dotenv/config";
import { createApp } from "./app";

const port = Number(process.env.PORT) || 4000;
const app = createApp();

app.listen(port, "0.0.0.0", () => {
  console.log(`job-matcher backend listening on port ${port}`);
});
