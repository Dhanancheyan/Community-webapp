const express = require("express");
const app = express();

app.get("/", (_, res) => res.send("API is running"));

app.listen(4000, () => console.log("API on 4000"));

