import { useState } from "react";
import axios from "axios";

function App() {

  const [news, setNews] = useState("");
  const [result, setResult] = useState("");

  const checkNews = async () => {

    const response = await axios.post(
      "http://127.0.0.1:5000/predict",
      { text: news }
    );

    setResult(response.data.prediction);
  };

  return (
    <div>

      <h2>Fake News Detector</h2>

      <textarea
        value={news}
        onChange={(e) => setNews(e.target.value)}
      />

      <br /><br />

      <button onClick={checkNews}>
        Check News
      </button>

      <h3>{result}</h3>

    </div>
  );
}

export default App;