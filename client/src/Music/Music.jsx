import "./Music.css";
import React from "react";

function template() {
  return (
    <div className="music">
      <h1>Music</h1>
      <iframe
        title="9/18 - philophilm live at pierogi palace"
        width="100%"
        height="300"
        allow="autoplay; encrypted-media"
        style={{ border: 0 }}
        src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/soundcloud%253Atracks%253A2403911406&color=%23ff5500&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true&visual=true"
      />
      <p>
        <a href="https://soundcloud.com/randomwalking">Kevin Zhang</a>
        {" · "}
        <a href="https://soundcloud.com/randomwalking/9-18-live-at-pierogi-palace">
          9/18 - philophilm live at pierogi palace
        </a>
      </p>
    </div>
  );
};

export default template;
