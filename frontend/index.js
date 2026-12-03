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
    var url="https://randomuser.me/api/";
    fetch(url)
        .then(response => response.json())
        .then(data => {
            var image=document.getElementById("user-image");
            var name=document.getElementById("user-name");
            var gender=document.getElementById("user-gender");

            image.src=data.results[0].picture.medium;
            name.innerHTML=data.results[0].name.first + " " + data.results[0].name.last;
            gender.innerHTML=data.results[0].gender;
        }); 
        
}
