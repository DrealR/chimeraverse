// For tests and stills only: a fighter standing still in the air, whole and fully charged, with whatever you change.
import {wear,MASS} from '../arena.mjs'
export const body=(more={})=>({i:0,x:[0,70,0],v:[0,0,0],mass:MASS,face:[0,0,1],armour:wear(),chips:[],charge:8e6,guard:-1,down:0,act:null,wait:0,step:null,...more})
