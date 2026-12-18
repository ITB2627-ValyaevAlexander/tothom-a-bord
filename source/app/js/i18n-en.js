// English strings (key|text). Missing keys fall back to Catalan.
export const EN = `
app.tag|Accessible rail companion
foot|Student prototype for RENFE Challenge 16 (24h d’Innovació 2026). Simulated data: not an official service.
back|Back
choose|Choose a station
optional|optional
cancel|Cancel
close|Close
save|Save
saved|Changes saved
remove|Remove
removed|Removed
change|Change
retry|Try again
loading|Loading…
sending|Sending…
today|Today
tomorrow|Tomorrow
min|{m} min
sim|Simulated
hdr.read|Read the page aloud
hdr.a11y|Accessibility
hdr.unread|{n} unread
hdr.theme|Switch light or dark mode
hdr.lang|Language
nav.home|Home
nav.trips|Trips
nav.assist|Assistance
nav.services|My services
nav.profile|Profile
w.title|The train adapts to you
w.lead|Plan, get alerts your way, get help.
w.lead_fa|Find your train. Get alerts. Ask for help.
w.start|Start
w.login|Sign in
w.register|Create an account
w.a11yHint|Adjust text, contrast and alerts with the accessibility button at the top.
h.hi|Hi, {n}
h.hiGuest|Hi
h.where|Where to?
h.next|Your next trip
h.help|Ask for assistance
h.helpSub|Boarding, getting off, finding your way
h.status|Service status
h.nAlerts|{n} alerts
h.works|Works between Montcada and Granollers
h.none|No trips yet.
al.noLift|no lifts working
al.someLift|{w} of {t} lifts working
s.from|From
s.to|To
s.swap|Swap origin and destination
s.date|Date
s.time|Approximate time
s.prefs|Accessibility preferences
s.go|Find trains
f.stepfree|Step-free stations
f.lowfloor|Low-floor train
f.assist|With assistance point
f.direct|No changes
fav.title|Favourite routes
fav.added|Added to favourites
fav.removed|Removed from favourites
fav.none|No favourites yet
fav.noneSub|Star a route to find it quickly.
r.title|Available trains
r.from|from {h}
r.filters|Filters
r.sort|Sort by
r.sortDep|Departure time
r.sortDur|Duration
r.count|{n} trains found
r.direct|Direct
r.transfers|{n} change
r.transfers_pl|{n} changes
r.none|No train matches these filters
r.noneSub|Remove a filter or change the time.
r.clear|Clear filters
r.note|Times, prices and status are simulated for the demo.
st.ok|On time
st.delay|{m} min late
st.cancel|Cancelled
acc.all|Accessible
acc.check|Check accessibility
acc.stepfree|Step-free access
r.legend|What do the icons mean?
r.legendNo|With “!”: not available, request assistance
skip|Skip to content
r.more|Show {n} more options
r.howGo|How do you want to go?
r.allOpts|All
r.nOpts|{n} ways
r.b.fast|Arrives first
r.b.acc|Most accessible
r.leavesIn|Leaves {s} in {m} min
tr.btn|Follow the train
tr.title|Where is my train?
tr.none|Choose a route to follow the train.
tr.sim|Simulation of the travel day ({d}). Not real-time data.
tr.towards|Towards {s}
tr.notYet|The train hasn’t left yet. It leaves {s} at {h}.
tr.ended|The train has reached {s}.
tr.at|The train is at {s}.
tr.between|The train is between {a} and {b}.
tr.arrivesMine|Arrives at your station ({s}) in
tr.arrivesDest|You reach {s} in
tr.now|Right now
tr.arrived|You have arrived
tr.updated|Updated at {h}
tr.yourStop|Your station
tr.waiting|Waiting to depart
tr.atShort|The train is here
tr.leftShort|Just left here
tr.plus|Skip 2 min (simulation)
ai.assistNow|Get help at {s} with one tap
ai.found|Here are your options to get to {d}.
ai.title|Tell me where you want to go
ai.sub|Type or say it as you would to a person. We’ll set everything up.
ai.ph|E.g.: I want to go to Manresa tomorrow morning, I use a wheelchair
ai.speak|Speak
ai.stop|Stop
ai.prepare|Plan my trip
ai.thinking|Thinking…
ai.err|Tell me a little about where you want to go.
ai.orPick|Or choose the stations
ai.understood|Here’s what I understood
ai.noDest|I couldn’t find the destination station. Try the station name.
ai.willAssist|I’ll request assistance at {s} 15 minutes before
ai.go|Yes, do it
ai.edit|I want to change it
ai.byAi|Interpreted with AI (Claude). Check it before confirming.
ai.byLocal|Interpreted by the basic offline assistant.
ai.autoReq|Assistance requested automatically at {s} at {h}.
ai.autoNote|Created automatically by the assistant.
ai.autoJourney|Assistance arranged at {n} stations along the route.
ai.easy|Explain it simply
a.autoAssist|Automatic assistance
a.autoAssistSub|When you start a trip, request help at changes and on arrival.
chat.ai|AI assistant. This is a demo: not real staff and it can’t make bookings.
p.noData|No sign-up and no personal data. Your preferences are only stored on this device.
nav.journey|Trip mode
h.favs|Your trips
w.tag|Accessible for everyone
h.tileA|Make the app yours
h.tileAs|Text, contrast, voice and alerts
h.tileJ|Journey mode
h.tileJs|We guide you stop by stop
d.map|Route map
map.label|Schematic map: from {o} to {d}{v}
map.via|, changing at {s}
map.now|You are at {s}. Destination: {d}
as.photoT|Station staff whenever you need them
as.photoS|To board, alight or find your way. No phone calls.
p.credits|Photo credits
p.creditsNote|Photos from Wikimedia Commons, resized for the demo.
acc.nostep|Steps or a broken lift
acc.lowfloor|Low-floor train
acc.step|Train with a step
acc.assist|Assistance at stations
acc.noassist|No staff at some station
acc.lifts|Lifts: {w} of {t} working
acc.nolift|No lift
acc.point|Staffed assistance point
acc.nopoint|No assistance staff
d.title|Trip details
d.none|No trip selected
d.priceNote|estimated price
d.buy|Buy (simulated)
d.assist|Ask for assistance
d.fav|Favourite
d.unfav|Remove favourite
d.issues|Good to know
d.cancelled|This train is cancelled. Choose another.
d.route|Route
d.transfer|Change to {l}, platform {p}. Leaves at {h} ({m} min to change).
d.doors|Doors on the {side}
d.acc|Station accessibility
d.services|On-board services
d.orient|Getting there and finding your way
door.r|right
door.l|left
sv.wheel|Wheelchair space
sv.pram|Space for prams and luggage
sv.bike|Bike space
sv.screens|Next-stop screens
sv.audio|Audio announcements
sv.ac|Air conditioning
o.1|Enter {s} and follow the purple line to platform {p}.
o.2lift|The lift is next to the main stairs.
o.2nolift|This station has broken lifts: ask for assistance if you need it.
o.3|Wait at the blue floor mark if you have a wheelchair, pram or luggage.
o.4|At {s}, get off and go to platform {p}. The app will warn you first.
o.5|At {s}, doors open on the {side}.
b.title|Buy ticket
b.needAuth|To keep the ticket in your account, sign in or create a test account.
b.fare|Ticket type
b.single|Single
b.return|Return
b.pax|People
b.less|One person fewer
b.more|One more person
b.sim|Simulated payment: no card is requested or stored.
b.confirm|Confirm · {t}
b.processing|Processing…
b.done|Ticket bought
b.doneSub|It’s in “My services”. Show this code on the train.
tk.title|Your ticket
tk.code|Ticket code
tk.platform|Platform {p}
tk.pax|{n} person(s)
tk.valid|Valid
tk.used|Used
tk.show|Show ticket
tk.detail|See the route
tk.sim|Simulated code for the demo.
j.title|Trip mode
j.start|Start trip mode
j.resume|Continue trip
j.ongoing|You have a trip in progress
j.none|No trip in progress
j.noneSub|Pick a ticket or try a sample trip.
j.example|Try a sample trip
j.now|You are at
j.departFrom|Leaving from
j.arrivedAt|You have arrived at
j.next|Next stop
j.minToDest|min to destination
j.whatNow|What to do
j.stay|Stay on the train. {n} stops to go.
j.stay_fa|Stay seated. Not your stop yet.
j.alightNext|Get off at the next stop: {s}. Doors on the {side}.
j.alightNext_fa|Get ready. Next stop is yours: {s}.
j.transferNext|At the next stop ({s}) you change trains.
j.transferNow|Get off at {s} and change to {l}, platform {p}. You have {m} min.
j.transferNow_fa|Get off here. Go to platform {p}. Take the {l} train.
j.insArrived|You’ve arrived. Doors on the {side}. {exit}
j.exitLift|The lift is at the end of the platform.
j.exitNoLift|Some lifts are broken: staff will meet you if you asked for help.
j.arrived|You have arrived at {s}
j.at|You are at {s}
j.delay|The train is {m} min late
j.platform|Platform change at {s}: now platform {p}
j.help|I need help now
j.helpSent|Alert sent. Staff know where you are.
j.all|All stops
j.youHere|You are here
sim.title|Demo simulator
sim.sub|Demo only: moves the train and creates alerts.
sim.adv|Next station
sim.delay|Simulate delay
sim.plat|Platform change
sim.end|End trip
as.emergency|This is everyday assistance. In an emergency call 112.
as.new|Ask for assistance
as.chat|Assistance chat
as.call|Call
as.mine|My requests
as.none|No requests
as.noneSub|When you ask for help, you’ll see its progress here.
rt.board|Boarding or getting off
rt.mobility|Mobility assistance
rt.orient|Finding my way in the station
rt.transfer|Help changing trains
rt.info|Accessibility information
rt.onboard|Help during the trip
rt.customer|Customer service
rt.incident|Report an issue
rq.type|What do you need?
rq.station|Station
rq.needs|How we can help you best
rq.notes|Comments
rq.contact|How should we contact you?
rq.note|In this concept, help can be requested on the spot, with no advance notice.
rq.send|Send request
rq.sent|Request sent
ct.chat|Chat
ct.call|Call
ct.sms|Text message
nd.wheel|I use a wheelchair
nd.ramp|I need a ramp to board
nd.dog|I travel with an assistance dog
nd.escort|I’d like to be accompanied in the station
nd.written|I prefer written communication
nd.time|I need more time to board and get off
req.s0|Received
req.s1|Confirmed
req.s2|Staff assigned
req.s3|Completed
req.cancelled|Request cancelled
req.see|See status
req.staff|They will meet you at the {s} assistance point.
req.simNote|Simulated status: advances on its own for the demo.
req.cancel|Cancel request
req.markDone|Mark as done
req.fromJourney|Sent from trip mode
chat.sim|Simulation: automatic demo replies, not real staff.
chat.hello|Hi! I’m the Tothom a bord assistant. How can I help?
chat.q1|I need a ramp
chat.q2|The lift isn’t working
chat.q3|I’m lost in the station
chat.label|Write your message
chat.ph|Type here…
chat.send|Send
chat.typing|Typing…
chat.clear|Clear conversation
bot.hi|Hi! Tell me what you need and I’ll help.
bot.ramp|Got it. You can request the ramp now in “Ask for assistance” and staff will wait at the carriage door. You can also turn on “Automatic assistance” in Accessibility.
bot.lift|Sorry about that. In “Trips” you can see which stations have broken lifts and the alternative exit. I can ask staff to accompany you.
bot.lost|Don’t worry. Tell me which station you’re at. Assistance staff can come and find you; choose “Finding my way in the station”.
bot.ticket|In “Trips” you’ll see an approximate price for each route. This app doesn’t sell tickets.
bot.default|Thanks. I’m passing this to a team member. Meanwhile you can create a request in “Ask for assistance”.
call.sim|Simulated call. No real call is made.
call.start|Start call
call.sub|You’ll see a live text transcript, useful if you don’t hear well.
call.with|Assistance centre (simulated)
call.tr|Live transcript
call.l1|Hello, assistance centre. How can we help?
call.l2|I can see your trip and preferences. We’re alerting station staff.
call.l3|They’ll meet you at the carriage door with the ramp. Anything else?
call.end|Hang up
call.ended|Call ended
sv.guest|Sign in to see tickets and purchases.
sv.tickets|Tickets
sv.next|Upcoming
sv.past|Used
sv.noTk|No tickets
sv.noTkSub|Tickets you buy will appear here.
sv.purchases|Purchases
sv.trip|Route
sv.total|Total
p.edit|Personal details
p.guest|You’re using the app as a guest. Everything works; an account keeps tickets and history.
p.notifs|Notifications
p.history|Trip history
p.demo|Demo scenarios
p.logout|Sign out
p.loggedOut|Signed out
p.privacy|Demo data is only stored in this browser.
p.reset|Reset demo data
p.resetDone|Demo data reset
f.name|Name
f.email|Email
f.emailHint|Use a made-up email, e.g. name@test.cat.
f.phone|Phone
f.pw|Password
f.pwHint|At least 8 characters and a number. Don’t use your usual password.
auth.demo|Demo: simulated sign-in. Data is only stored in this browser.
auth.useDemo|Use the test account
auth.forgot|Forgot password
auth.have|I already have an account
auth.create|Create account
auth.created|Account created. Welcome!
auth.welcome|Welcome back, {n}
auth.consent|I understand this is a demo and data is only stored in this browser.
rec.lead|Enter your account email and we’ll give you a code.
rec.send|Send code
rec.sim|Simulation: the code you’d receive by email is {c}.
rec.noAccount|none (there is no account with that email in this demo)
rec.code|6-digit code
rec.newpw|New password
rec.save|Save and sign in
rec.done|Password changed
n.readAll|Mark all as read
n.none|No notifications
n.new|New
notif.welcome|Welcome to Tothom a bord.
notif.lift|{s}: lifts out of service. We suggest another station.
notif.bought|Ticket bought: {o} → {d}.
notif.req|Request received: {type} at {s}.
notif.step1|Request confirmed: {type}.
notif.step2|Staff assigned for: {type}.
a.title|Accessibility
a.lead|Mix and match. Saved on this device, no account needed.
a.read|Reading and display
a.text|Text size
a.textN|Text {n}%
a.smaller|Smaller text
a.bigger|Larger text
a.contrast|High contrast
a.theme|Colour mode
a.th.auto|Automatic
a.th.light|Light
a.th.dark|Dark
a.easy|Easy read
a.simple|Simplified interface
a.big|Large buttons
a.picto|Pictograms with text
a.motion|Reduce motion
a.alerts|How you get alerts
a.visual|Visual alerts
a.sound|Sound alerts
a.vib|Vibration
a.vibNo|This device can’t vibrate
a.tts|Read aloud
a.ttsNo|This browser can’t read aloud
a.test|Test an alert
a.testMsg|This is a test alert
a.voice|Voice control
a.voiceSub|Say “trips”, “assistance” or “profile” to go there.
a.voiceNo|The microphone isn’t available here. It would work in an installed app.
a.voiceTry|Speak now
a.listening|Listening…
a.voiceUnknown|I didn’t understand “{s}”
a.voiceErr|Couldn’t use the microphone
a.lang|Language
a.needs|Assistance preferences
a.needsSub|Optional. No diagnosis needed: tick only what helps you.
a.kb|Keyboard
a.kbSub|Tab to move, Enter to choose. Alt+A opens this screen, Alt+H assistance.
a.reset|Reset options
a.resetDone|Options reset
a.on|On
a.off|Off
demo.title|Demo scenarios
demo.lead|Each scenario applies preferences and opens the right screen.
demo.go|Activate
sc.on|Scenario on: {n}
sc.older|Older person planning a trip
sc.olderSub|150% text and large buttons. Opens search for Sants → Granollers.
sc.visual|Person with low vision
sc.visualSub|175% text, high contrast and read aloud.
sc.hearing|Deaf or hard-of-hearing person
sc.hearingSub|Visual and vibration alerts, no sound. Opens trip mode: move the train.
sc.mobility|Person with reduced mobility
sc.mobilitySub|Wheelchair and ramp needs saved. Opens an assistance request.
sc.account|User checking their trips
sc.accountSub|Signs in with the test account and opens tickets and requests.
sc.cognitive|Person who needs a simple interface
sc.cognitiveSub|Simplified interface, easy read, pictograms, no motion.
err.from|Choose the origin station.
err.to|Choose the destination station.
err.same|Origin and destination can’t be the same.
err.date|Choose today or a future day.
err.email|Enter a valid email, e.g. name@test.cat.
err.pw|Enter the password.
err.pwRule|At least 8 characters and one number.
err.name|Enter your name.
err.consent|You need to accept to continue.
err.exists|There is already an account with this email.
err.login|Email or password is incorrect.
err.code|The code is wrong or has expired.
err.auth|Sign in to buy.
err.net|No connection. Try again when you’re online.
err.phone|Enter a valid phone or leave it empty.
err.type|Choose what you need.
err.station|Choose the station.
net.on|Back online
net.off|Offline: you can still see what you’ve saved
`;
