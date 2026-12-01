# Anatomy lab module contract

Isolated candidate, 2026-12-01. All lengths are metres, Y is up, course progress generally follows +X. No main game imports. JavaScript ES modules, bundled into one offline HTML using locally installed tooling. Three.js 0.187.0 is copied from the existing local installation with its license. No browser automation or alternate browser path is authorized.

## Course data

`courses.mjs` exports `COURSES` and `KITS` arrays. A kit: `{id,name,description,legs,arms,wing,heart}`. A course: `{id,name,region,subtitle,description,hint,kit,color,spawn:{x,y,z},bounds:{minX,maxX,minZ,maxZ},platforms,anchors,winds,objects,sockets,gates,rings,goal,requirements,steps}`. Spawn Y is foot height. Kit is an ID. Steps are short instructional strings.

- platform: `{id,x,y,z,w,h,d,color?,slopeX?,low?}`. x/z are centre, y is top at centre, bottom is y-h. slopeX is top rise per metre X. Solid AABB, ramps have sloping top. Any optional `requires` names a latched socket, otherwise always active. `low` is just a label, not physics.
- anchor: `{id,x,y,z,kind:'swing'|'climb',range?,requires?}`. Grab selects nearest eligible in range. Swing attaches a rope; climb reels via forward/back input and can mantle above its anchor with Jump.
- wind: `{id,x,y,z,w,h,d,vx,vy,vz,requires?}`. Centre volume; acceleration only while gliding, visible animated currents.
- object: `{id,x,y,z,kind:'crate'|'seed',socket?,color?}`. y is bottom, movable half-metre cube with collisions; arms can carry/throw, Heart pulls at range. Socket names are suggestions only, actual socket accepts `objectId`.
- socket: `{id,x,y,z,r,objectId,label}`. Object nearby latches permanently in this attempt. Seed socket can reveal platforms/anchors via requires.
- gate: `{id,x,y,z,w,h,d,requires}`. y is top. Solid until socket is latched.
- ring: `{id,x,y,z,r,label,form?}`. Collect within radius, optionally torso/upright only. All rings required; order free.
- goal: `{x,y,z,r,label}`. Reach on ground after rings and requirements.
- requirements: array of event IDs which must have occurred (e.g. grab,swing,climb,carry,throw,jump,chain,rev,tunnel,glide,wind,heart,socket,form). Avoid requiring a tunnel event until sim implementation confirms support.

## Runtime state and renderer

`model.mjs`: `createLab(course,kit)` returns mutable lab; `stepLab(lab,input,dt)` fixed 1/120 preferred, dt no larger than 1/60. `restartLab(lab)` resets attempt. Player foot position `lab.p={x,y,z,vx,vy,vz,yaw,form,grounded,gliding,wingTime,charge,grab:null|{id,length},carrying:null|string,jumpChain,roll,landSquash}`. Additional lab fields: `course,kit,time,finished,finishTime,falls,events:Map<string,number>,collected:Set,latched:Set,objects:[cloned objects with vx/vy/vz],trail:[],message,messageTime,target:null|{kind,id,x,y,z},heartPulse,metrics:{maxSpeed,maxHeight,grabs,forms},sequence:[{time,event}],ghost:[]`. Renderer should use defensive defaults for new fields. `active(lab,item)` returns !item.requires || lab.latched.has(item.requires).

`render.mjs`: `createRenderer(canvas)` returns `{load(course),draw(lab,dt),setView(mode),recenter(),getYaw(),resize(),dispose()}`. Camera-relative forward is `{x:sin(yaw),z:cos(yaw)}`. Camera starts behind player looking along +X (yaw PI/2). Draw owns perspective follow camera, readable target/rope/body/form animations, original procedural world geometry, no text UI. No GPU claims until actually observed. Optional overview camera.

## Controls and HTML

`controls.mjs`: `createControls(canvas)` returns `{sample(dt),clear(),destroy(),device}`. Sample `{mx,mz,lookX,lookY,jump,jumpHeld,grab,grabHeld,heart,heartHeld,form,charge,reset,pause,recenter,view}`. mx screen-right, mz forward; app transforms to world via renderer yaw. Edge inputs true once, held independent. WASD/arrows, Space, E grab/release/carry/throw, Q Heart, C form, Shift brake/rev, R reset, P/Esc pause, V camera centre, O overview. Touch joystick plus JUMP/GRAB/HEART/FORM/REV, reset/pause/view buttons. Xbox A/B/Y/LB/RT; right stick camera, R3 recenter, Menu pause. No attack advertised because not implemented. Mouse drag camera without pointer lock. Blur/hidden/pointercancel must clear.

`shell.html` + `style.css` by controls worker. Root element `#game` canvas, `#course-select`, `#kit-select`, `#restart`, `#pause`, `#view`, `#sound`, `#export`, `#help`, `#help-panel` (hidden), `#close-help`, `#title`, `#subtitle`, `#hint`, `#objective`, `#time`, `#speed`, `#height`, `#body`, `#ability`, `#notice`, `#results` (hidden), `#results-body`, `#again`, `#next`, `#records`, `#progress`, `#error` (hidden), `#touch-controls`, `#stick`, `#knob`. Touch actions use `data-action` matching input. Shell placeholders `<!--STYLE-->` and `<!--SCRIPT-->` for packer. Agent can extend IDs but tell root. Interface designed for desktop and landscape Fold touch, usable portrait fallback. UI is root's `app.mjs` responsibility.

No em dashes. Do not write outside assigned files. All decisions reversible, no story canon. No tests by hooks, no new packages, no core runtime changes.
