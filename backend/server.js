const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const { detectFakeNews } = require("./model");

const app = express();

app.use(cors());
app.use(bodyParser.json());

app.post("/predict", async (req, res) => {

  const text = req.body.text;

  const result = await detectFakeNews(text);

  res.json(result);

});

app.listen(5000, () => {
    console.log("Server running on port 5000");
});

app.get("/", (req, res) => {
  res.send("Fake News Detection API is running 🚀");
});