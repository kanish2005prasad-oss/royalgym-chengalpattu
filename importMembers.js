import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCOGXVkWQfM3TWOCmPaWCP42Gn-2T220HM",
  authDomain: "royal-gym-c1ba9.firebaseapp.com",
  projectId: "royal-gym-c1ba9",
  storageBucket: "royal-gym-c1ba9.firebasestorage.app",
  messagingSenderId: "405408357748",
  appId: "1:405408357748:web:64883f7017cf66c702a021",
  measurementId: "G-C4NYWM9PZ9"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const members = [
  { number: 1, name: "Rohan A.", dueDate: "2/7/26" },
  { number: 2, name: "Sivanagendhan A.", dueDate: "13/7/26" },
  { number: 3, name: "Aravindh", dueDate: "4/6/26" },
  { number: 4, name: "Arjun", dueDate: "9/7/26" },
  { number: 5, name: "Arul", dueDate: "16/7/26" },
  { number: 6, name: "Bharath Kumar B.", dueDate: "8/7/26" },
  { number: 7, name: "Balaji V.", dueDate: "27/7/26" },
  { number: 8, name: "Saran M.", dueDate: "2/7/26" },
  { number: 9, name: "Bhagath", dueDate: "9/7/26" },
  { number: 10, name: "Bharanidharan", dueDate: "5/7/26" },
  { number: 11, name: "Chandru", dueDate: "2/7/26" },
  { number: 12, name: "Joshua D.", dueDate: "4/7/26" },
  { number: 13, name: "Dharshan", dueDate: "1/7/26" },
  { number: 14, name: "Dinesh T.", dueDate: "2/7/26" },
  { number: 15, name: "Akash E.", dueDate: "15/7/26" },
  { number: 16, name: "Fardeen", dueDate: "9/7/26" },
  { number: 17, name: "Gokulakrishnan G.M.", dueDate: "3/7/26" },
  { number: 18, name: "Ganesh", dueDate: "15/7/26" },
  { number: 19, name: "Ganesh", dueDate: "5/8/26" },
  { number: 20, name: "Gnamamoorthy", dueDate: "7/06/26" },
  { number: 21, name: "Gowtham D.", dueDate: "13/7/26" },
  { number: 22, name: "Guna", dueDate: "1/7/26" },
  { number: 23, name: "Gurumoorthy C.", dueDate: "1/7/26" },
  { number: 24, name: "Hari Raj J.", dueDate: "1/7/26" },
  { number: 25, name: "Harshan", dueDate: "3/7/26" },
  { number: 26, name: "Hemanth Kumar J.", dueDate: "19/6/26" },
  { number: 27, name: "Jayaran", dueDate: "10/7/26" },
  { number: 28, name: "Jeshvanth", dueDate: "4/7/26" },
  { number: 29, name: "Sivasankar", dueDate: "6/7/26" },
  { number: 30, name: "Sakthivel K.", dueDate: "12/7/26" },
  { number: 31, name: "Surya K.", dueDate: "4/7/26" },
  { number: 32, name: "Karthi", dueDate: "17/7/26" },
  { number: 33, name: "Nandha L.", dueDate: "6/7/26" },
  { number: 34, name: "Kumaran M.", dueDate: "12/7/26" },
  { number: 35, name: "Maria Joshua M.", dueDate: "1/7/26" },
  { number: 36, name: "Vignesh M.", dueDate: "10/7/26" },
  { number: 37, name: "Mohamed Asad", dueDate: "12/7/26" },
  { number: 38, name: "Naresh", dueDate: "16/7/26" },
  { number: 39, name: "Naresh Kumar G.", dueDate: "7/7/26" },
  { number: 40, name: "Sivakumar P.", dueDate: "9/7/26" },
  { number: 41, name: "Prabhakaran", dueDate: "17/07/26" },
  { number: 42, name: "Pradeep", dueDate: "16/7/26" },
  { number: 43, name: "Praveen K.", dueDate: "19/7/26" },
  { number: 44, name: "Akash R.", dueDate: "5/7/26" },
  { number: 45, name: "Dhina R.", dueDate: "8/7/26" },
  { number: 46, name: "Kanish Prasad R.", dueDate: "07/07/26" },
  { number: 47, name: "Santhosh R.", dueDate: "8/7/26" },
  { number: 48, name: "Vignesh R.", dueDate: "11/07/26" },
  { number: 49, name: "Vimal R.", dueDate: "5/7/26" },
  { number: 50, name: "Ravi", dueDate: "1/7/26" },
  { number: 51, name: "Mithlesh Kumar S.", dueDate: "02/07/26" },
  { number: 52, name: "Perumal S.", dueDate: "3/7/26" },
  { number: 53, name: "Sabeer Ahamed", dueDate: "1/7/26" },
  { number: 54, name: "Sagayam", dueDate: "17/7/26" },
  { number: 55, name: "Sam", dueDate: "27/7/26" },
  { number: 56, name: "Sanjay T.", dueDate: "01/07/26" },
  { number: 57, name: "Sanjeevi", dueDate: "28/05/26" },
  { number: 58, name: "Sankaralingam", dueDate: "11/07/26" },
  { number: 59, name: "Sathish L.", dueDate: "12/7/26" },
  { number: 60, name: "Selvam", dueDate: "03/07/26" },
  { number: 61, name: "Sreeshanth S.", dueDate: "15/7/26" },
  { number: 62, name: "Sriram", dueDate: "25/7/26" },
  { number: 63, name: "Darshan T.", dueDate: "11/7/26" },
  { number: 64, name: "Kameshesh S.", dueDate: "17/7/26" },
  { number: 65, name: "Tilak", dueDate: "1/7/26" },
  { number: 66, name: "Karthik V.", dueDate: "5/7/26" },
  { number: 67, name: "Kavi V.", dueDate: "28/6/26" },
  { number: 68, name: "Vasanth", dueDate: "4/07/26" },
  { number: 69, name: "Yashvant", dueDate: "18/7/26" },
  { number: 70, name: "Venkatesh", dueDate: "30/6/26" },
  { number: 71, name: "Vijay", dueDate: "19/7/26" },
  { number: 72, name: "Vijay R.", dueDate: "24/7/26" },
  { number: 73, name: "Vinith G.M.", dueDate: "16/7/26" },
  { number: 74, name: "Yuvaraj", dueDate: "3/7/26" }
];

async function importData() {
  for (const member of members) {
    const docRef = doc(db, "members", String(member.number));
    await setDoc(docRef, {
      number: member.number,
      name: member.name,
      dueDate: member.dueDate,
      status: "paid",
      createdAt: serverTimestamp()
    });
  }
  console.log("All 74 members inserted successfully");
}

importData().catch(console.error);
