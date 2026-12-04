//alert("Welcome to Workshop 6");
var users=[{
    "name":"Ayub",
    "gender":"male",
    "image":"john.png"
},

{
    "name":"OMar",
    "gender":"female",
    "image":"jane.png"
}
]

var curId=0;
function toggleImage(){
    curId=(curId+1)%users.length;

    var image=document.getElementById("user-image");
    var name=document.getElementById("user-name");
    var gender=document.getElementById("user-gender");

    
    image.src=users[curId].image;
    name.innerHTML=users[curId].name;
    gender.innerHTML=users[curId].gender;
}

function RandomUser(){
    var apiBase = window.location.protocol === "file:" ? "http://localhost:5000" : "";
    fetch(apiBase + "/api/users/randomuser")
        .then(response => {
            if (!response.ok) {
                throw new Error("Request failed with status " + response.status);
            }
            return response.json();
        })
        .then(data => {
            var image=document.getElementById("user-image");
            var name=document.getElementById("user-name");
            var gender=document.getElementById("user-gender");

            image.src=data.image || "john.png";
            name.textContent=data.name;
            gender.textContent=data.gender;
        })
        .catch(error => {
            console.error("Could not load a random user:", error);
            alert("Could not load a random user. Check that the server is running.");
        });
}
