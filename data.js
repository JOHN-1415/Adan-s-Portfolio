/**
 * Default Portfolio Data Store
 * ----------------------------
 * Holds the default published content for John Adan J R's portfolio.
 * Changes made in the Admin Console are saved immediately to your browser's
 * localStorage. To publish updates for all visitors, open Admin ->
 * "Publish / Sync" -> "Download data.js" and replace this file in your repo.
 */
window.DEFAULT_PORTFOLIO_DATA = {
    meta: {
        name: "JOHN ADAN J R",
        shortName: "ADAN",
        roleLine: "Information Technology Student | Java Enthusiast | Problem Solver | Prompt Engineer",
        resumePath: "Adan_Resume(U on 21-11-2025).pdf",
        profileImage: "profile-black coat.jpeg",
        about: "I am an Information Technology student with Java as my core expertise, supported by a strong foundation in C, Python, and database systems. My skill set also includes proficiency in AI tools, Microsoft Word, and Microsoft Excel, which I utilize effectively in both academic and project environments. I have completed specialized training in Prompt Engineering, further enhancing my ability to work with advanced AI-driven solutions. With a commitment to continuous learning and professional growth, I strive to apply my technical expertise to deliver innovative and impactful outcomes.",
        email: "johnadan0606@gmail.com",
        phone: "+91 90428 05421",
        linkedin: "https://www.linkedin.com/in/johnadan25",
        github: "https://github.com/JOHN-1415",
        mailEndpoint: "https://formsubmit.co/ajax/johnadan0606@gmail.com",
        web3formsKey: "",
        year: "2026"
    },

    skills: [
        { id: "sk-1", name: "Core Java", category: "Languages" },
        { id: "sk-2", name: "Python", category: "Languages" },
        { id: "sk-3", name: "C", category: "Languages" },
        { id: "sk-4", name: "HTML", category: "Web" },
        { id: "sk-5", name: "CSS", category: "Web" },
        { id: "sk-6", name: "JavaScript", category: "Web" },
        { id: "sk-7", name: "PWA", category: "Web" },
        { id: "sk-8", name: "MySQL", category: "Database" },
        { id: "sk-9", name: "Git", category: "Tools" },
        { id: "sk-10", name: "GitHub", category: "Tools" },
        { id: "sk-11", name: "VS Code", category: "Tools" },
        { id: "sk-12", name: "OOP", category: "Concepts" },
        { id: "sk-13", name: "DSA", category: "Concepts" },
        { id: "sk-14", name: "ML", category: "Concepts" },
        { id: "sk-15", name: "NLP", category: "Concepts" },
        { id: "sk-16", name: "SDLC", category: "Concepts" },
        { id: "sk-17", name: "Agile", category: "Concepts" }
    ],

    internships: [
        {
            id: "in-1",
            role: "Software Developer Intern",
            company: "Jayple Private Limited",
            date: "July 2026",
            badge: "Enterprise Dev",
            description: "Worked as a software developer in the development of enterprise level applications named Jayple and Jayple Vendor."
        },
        {
            id: "in-2",
            role: "Training Intern",
            company: "Zoho Corporation",
            date: "October 2025 (14 days)",
            badge: "Immersive Training",
            description: "Participated in a structured 14-day self-directed learning program at Zoho's premises alongside fellow interns. Engaged with Zoho staff members and peers to explore industry development practices and collaborative problem-solving."
        }
    ],

    projects: [
        {
            id: "pr-1",
            title: "Digilocker System",
            icon: "fas fa-lock",
            tags: ["PHP", "MySQL", "Web"],
            description: "A web-based application using PHP & MySQL for secure document storage and management.",
            link: "https://github.com/JOHN-1415/Digilocker-System"
        },
        {
            id: "pr-2",
            title: "Online Voting System",
            icon: "fas fa-vote-yea",
            tags: ["Java", "AWT", "Desktop"],
            description: "A Java AWT project enabling efficient online voting with user-friendly interfaces.",
            link: ""
        }
    ],

    certifications: [
        {
            id: "ct-1",
            title: "Programming in Java",
            issuer: "NPTEL",
            year: "2024",
            image: "JAVA-NPTEL.png",
            link: ""
        },
        {
            id: "ct-2",
            title: "Introduction to Database",
            issuer: "NPTEL",
            year: "2025",
            image: "DBMS.png",
            link: ""
        },
        {
            id: "ct-3",
            title: "HackerRank Challenge for Java (Basics)",
            issuer: "HackerRank",
            year: "2025",
            image: "JAVA(BASIC).png",
            link: ""
        },
        {
            id: "ct-4",
            title: "Prompt Engineering with ChatGPT",
            issuer: "LinkedIn",
            year: "2025",
            image: "prompt eng c2.jpg",
            link: ""
        },
        {
            id: "ct-5",
            title: "Git Essential Training",
            issuer: "LinkedIn",
            year: "2025",
            image: "git.png",
            link: ""
        },
        {
            id: "ct-6",
            title: "Zoho Training Internship",
            issuer: "Zoho Corporation",
            year: "2025",
            image: "ZohoCert.png",
            link: ""
        }
    ]
};
