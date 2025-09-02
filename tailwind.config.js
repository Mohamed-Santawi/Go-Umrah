/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        cairo: ["Cairo", "sans-serif"],
      },
      colors: {
        main: "hsl(173,100%,25%)",
        "custom-green-800": "hsl(173,100%,25%)",
        sub: "hsl(45,85%,60%)",
        facebook: "#1877F2",
        twitter: "#1DA1F2",
        instagram: "#E4405F",
        linkedin: "#0077B5",
        youtube: "#FF0000",
      },
    },
  },
  plugins: [],
};
