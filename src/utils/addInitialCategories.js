// This is a helper script to add initial trip categories to Firebase
// You can run this in the browser console or create a temporary page to execute it

import { db } from "./firebase/config";
import { collection, addDoc } from "firebase/firestore";

const initialCategories = [
  {
    name: "رحلات عمرة كاملة",
    slug: "complete",
    description: "باقات شاملة تتضمن التأشيرة والطيران والإقامة والمواصلات وزيارة المعالم",
    imageUrl: "", // Add your image URL here
    imagePath: "",
  },
  {
    name: "رحلات عمرة ترانزيت", 
    slug: "transit",
    description: "باقات مخصصة للمسافرين العابرين عبر المملكة العربية السعودية",
    imageUrl: "", // Add your image URL here
    imagePath: "",
  },
  {
    name: "رحلات عمرة مرنة",
    slug: "flexible", 
    description: "عمرة مرنة يمكنك تخصيصها حسب رغبتك من حيث المدة، الفندق، والخدمات، بما يتناسب مع ميزانيتك",
    imageUrl: "", // Add your image URL here
    imagePath: "",
  },
];

export const addInitialCategories = async () => {
  try {
    for (const category of initialCategories) {
      await addDoc(collection(db, "categories"), {
        ...category,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
    console.log("Initial categories added successfully!");
  } catch (error) {
    console.error("Error adding initial categories:", error);
  }
};

// To use this, call: addInitialCategories();
