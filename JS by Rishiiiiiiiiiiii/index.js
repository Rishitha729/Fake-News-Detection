console.log('Hellow');
console.log("I love pizza");
//question number 1
let a = "rishi"
let b = 2004
console.log(a+b)

//question number 2
let c ="chitti"

console.log(typeof c)
console.log(typeof a+b)

cost e={
  name:"Rishi",
  section:26,
  isPrincipal:false
  
}
//in cons we cannot add anything and we cannot change anything

const dict ={
  appreciate :"recognise the full worth of.",
  ataraxia:"state of freedom from emotional disturbance and anxiety."
  yakka:"work,especially hard work"
}

console.log(dict[yakka])

// operations
console.log("Operations in js")

let a = 45;
let b = 9;
console.log("a+b=",a+b)
console.log("a-b=",a-b)
console.log("a*b=",a*b)
console.log("a/b=",a/b)
console.log("a%b=",a%b)
console.log("++a=",++a)
console.log("a=",a)
console.log("a--",a--)
console.log("--a",--a)
console.log("a++",a++)

let ass =91;
ass =+ 9
console.log("ass")

//Comparision operator
let comp1 = 8;
let comp2 = 9;
console.log("comp1 ==comp2 is",comp1 == comp2)
console.log("comp1 ==comp2 is",comp1 != comp2)
console.log("comp1 ===comp2 is",comp1 === comp2)//same as ==
console.log("comp1 !==comp2 is",comp1 !==comp2)//same as !=

//conditional statements

let a = prompt("Heyy,What's your age??")
if(a>18){
    alert("Kothage molishina athulu balishinaya ra pooka!!")
}else{
    alert("Poora pilla bacha nayalla")

    

let a = prompt("Heyy,What's your age??")
if(a>18){
    alert("Kothage molishina athulu balishinaya ra pooka!!")
}else if(a=18){
    alert("Uduku raktam chinnaga ra nayana")
}
else{
    alert("Poora pilla bacha nayalla")
}
//Functions-reuability
//OOP-
    //class-it gives a blue print of realworld entities
    //functions,classes,objects are all the same things they are used in different places


//class
class Rishi{
    constructor(name,year){
        this.name=name;
        this.year=year;
    }
} 


//sum,num and using function-task sir ichindi
//car
base car
familycar-inherits car
luxury car -inherits car-speed and brake are differet
class Car{

}

//arrow functions-easily use [this] keyword

const add =(a,b) => {
    return a+b;
};

//rest operator

function sum(...numbers){
    return numbers.reduce((total,n) => total +n,0);
}
console.log(sum(1,2,3));
console.loh(sum(4,5,6,7);)
