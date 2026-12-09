// Long-form articles with a misconception and a hard scenario question, for the core science topics.
export const LONG = {}
Object.assign(LONG, {
"homeostasis": {
more: [
"Homeostasis works mostly through negative feedback loops with three parts: a receptor that detects a deviation, an integrating center (often the hypothalamus or brainstem) that compares it with a set point, and an effector that opposes the change. When core temperature rises above about 37 °C, hypothalamic neurons trigger sweating and dilation of skin blood vessels, and heat is lost until temperature returns toward the set point.",
"Positive feedback is the exception, amplifying a change until an endpoint is reached. During childbirth, stretch of the cervix stimulates oxytocin release, which strengthens uterine contractions and stretches the cervix further, until the baby is delivered. Blood clotting is another example. Because homeostasis is a dynamic range rather than a fixed value, disease such as diabetes mellitus can be viewed as failure of a control loop, here regulation of blood glucose by insulin."
],
points: [
"Blood pH is held in a narrow range of about 7.35 to 7.45.",
"The hypothalamus acts as the main thermostat integrating center for body temperature.",
"Shivering and sweating are effectors working in opposite directions to defend temperature.",
"Insulin and glucagon from the pancreas oppose each other to regulate blood glucose.",
"Set points can shift, as when a fever raises the hypothalamic target temperature."
],
miss: "Homeostasis means every internal variable stays at one exact fixed value at all times.",
scn: { q: "A drug blocks the effector response in a negative feedback loop but leaves the receptor and control center working. What happens to the regulated variable after a disturbance?", a: "The variable stays deviated because nothing opposes the change, even though it is sensed.", w: ["The variable is corrected faster because the control center signals more strongly.", "The loop reverses into positive feedback and returns the variable to normal.", "The receptor adapts and resets the set point to the new value."] }
},
"alveoli": {
more: [
"Alveolar walls are extraordinarily thin, so the blood-gas barrier is only about 0.5 micrometers thick. It consists of type I pneumocytes, a fused basement membrane, and capillary endothelium. Oxygen diffuses down its partial pressure gradient, from roughly 100 mmHg in alveolar air to about 40 mmHg in arriving venous blood, while carbon dioxide moves the opposite way. The huge surface area of 70 square meters or more makes this passive diffusion efficient.",
"Besides type I cells, which form the gas-exchange surface, alveoli contain type II pneumocytes that secrete surfactant and can regenerate type I cells after injury. Alveolar macrophages patrol the surface and engulf inhaled particles. In emphysema, alveolar walls break down and merge into larger spaces, shrinking surface area and causing breathlessness. In pneumonia, alveoli fill with fluid and pus, so gas exchange in those regions fails."
],
points: [
"Type II pneumocytes secrete surfactant and act as progenitors for damaged type I cells.",
"Pores of Kohn connect neighboring alveoli and allow collateral air flow.",
"Alveolar macrophages clear inhaled particles from the gas-exchange surface.",
"Emphysema destroys alveolar walls and reduces surface area available for diffusion.",
"Pulmonary edema thickens the diffusion path by filling alveoli or interstitium with fluid."
],
miss: "Oxygen is actively pumped across alveolar walls using energy from the lung cells.",
scn: { q: "In pulmonary fibrosis the alveolar-capillary membrane thickens. Why does exercise worsen hypoxemia more than rest in these patients?", a: "Faster blood transit leaves too little time for oxygen to equilibrate across the thickened barrier.", w: ["Exercise reduces alveolar surface area by collapsing the type II pneumocytes.", "Faster breathing raises alveolar carbon dioxide, which blocks oxygen binding to alveolar walls.", "Thickened membranes actively pump oxygen out of the blood during exertion."] }
},
"tendon": {
more: [
"Tendon is dense regular connective tissue. Parallel bundles of type I collagen are arranged along the line of pull, with rows of fibroblasts called tenocytes between them. This gives enormous tensile strength: a tendon can bear loads several times body weight. The Achilles tendon, the thickest in the body, endures forces of six to eight times body weight during running, storing and returning elastic energy with each stride.",
"Tendons attach to bone at an enthesis, where tissue gradually changes from tendon to fibrocartilage, mineralized fibrocartilage and bone, spreading stress. Their blood supply is limited, so healing is slow. Overuse leads to tendinopathy, with disorganized collagen rather than true inflammation in chronic cases. Complete rupture, as of the Achilles during sudden push-off, often needs surgery. Many tendons are wrapped in synovial sheaths that reduce friction, as in the wrist and fingers."
],
points: [
"Tendon is composed chiefly of type I collagen arranged in parallel bundles.",
"The enthesis is the graded transition zone where tendon inserts into bone.",
"Synovial sheaths lubricate tendons that pass through tight spaces like the wrist.",
"Tenocytes are the fibroblast-like cells that maintain tendon collagen.",
"Golgi tendon organs inside tendons sense tension and inhibit excessive muscle force."
],
miss: "Tendons are highly stretchy elastic tissue that lengthens easily to absorb force.",
scn: { q: "A tendon is cut and surgically repaired. Compared with muscle, why does it regain strength slowly even with a good repair?", a: "Its sparse blood supply and low cell density limit delivery of repair cells and collagen production.", w: ["Tendons contain no collagen, so the repair must rely on slow nerve growth.", "Tendon cells cannot divide because they are all multinucleated like muscle fibers.", "Tendons are rich in vessels, which causes clotting that blocks repair."] }
},
"ligament": {
more: [
"Ligaments are dense connective tissue made mainly of type I collagen with some elastin, though less perfectly aligned than in tendons. They act as passive stabilizers, guiding the bones through normal motion and tightening at the extremes to prevent dislocation. In the knee, the anterior cruciate ligament stops the tibia sliding forward on the femur, while the medial collateral ligament resists sideways force on the inner knee.",
"Ligaments also contain mechanoreceptors that feed proprioceptive information to the nervous system, so injury affects joint position sense as well as stability. Sprains are graded: grade I is microscopic stretching, grade II a partial tear, and grade III a complete rupture. Because ligaments are poorly vascularized, the ACL has very little capacity to heal after rupture and is typically reconstructed with a graft. The ligamentum flavum of the spine is unusual in being rich in elastin."
],
points: [
"A sprain is a ligament injury, whereas a strain involves muscle or tendon.",
"Collateral ligaments of the knee resist sideways forces on the joint.",
"Ligaments contain mechanoreceptors that contribute to joint position sense.",
"The ligamentum flavum in the spine contains unusually high amounts of elastin.",
"Complete ACL tears rarely heal and are often replaced with a tendon graft."
],
miss: "A sprain is an injury to a tendon, while a strain is an injury to a ligament.",
scn: { q: "After a complete ACL rupture, a patient reports the knee giving way when pivoting, yet quadriceps strength is normal. What explains the instability?", a: "The passive restraint against forward tibial sliding is lost, which muscle strength alone cannot fully replace.", w: ["The quadriceps tendon has detached from the patella, removing knee extension.", "Cartilage of the femur has dissolved, leaving bone surfaces grinding.", "The ACL normally pumps synovial fluid, and its loss dries out the joint."] }
},
"peristalsis": {
more: [
"Peristalsis is coordinated by the enteric nervous system, a network of neurons in the gut wall. When a bolus stretches the wall, sensory neurons activate interneurons that cause circular muscle to contract behind the bolus, via acetylcholine and substance P, while the muscle ahead relaxes through nitric oxide and VIP. This is called the law of the intestine. In the esophagus, a wave travels at about 2 to 4 cm per second, so swallowing works even when lying down.",
"Control is modulated by the autonomic system: parasympathetic input through the vagus increases motility, while sympathetic input reduces it. Disorders show the importance of the pattern. In achalasia, loss of inhibitory neurons in the lower esophagus prevents relaxation of the sphincter, and food accumulates. In Hirschsprung disease, absent enteric ganglia in the distal colon block peristalsis there. Opioids slow transit, causing constipation, and paralytic ileus occurs after abdominal surgery."
],
points: [
"The enteric nervous system can coordinate peristalsis without input from the brain.",
"Nitric oxide and VIP mediate relaxation of the muscle ahead of the bolus.",
"Parasympathetic vagal input increases gut motility; sympathetic input reduces it.",
"Achalasia results from loss of inhibitory neurons in the lower esophagus.",
"Opioids slow peristalsis, which is why they commonly cause constipation."
],
miss: "Peristalsis relies on gravity, so food cannot reach the stomach while a person lies down.",
scn: { q: "A child lacks enteric ganglia in the distal colon and has severe constipation with a narrowed segment. Why does stool back up above it?", a: "The aganglionic segment cannot relax ahead of the bolus, so propulsive waves fail to pass.", w: ["The segment contracts too weakly because it has too many inhibitory neurons.", "The segment secretes excess mucus, which dissolves the propulsive muscle layer.", "Gravity cannot move stool through narrow regions, so the vagus must push it."] }
},
"baroreceptor": {
more: [
"Baroreceptors are stretch-sensitive nerve endings in the walls of the carotid sinus and aortic arch. The carotid sinus signals via the glossopharyngeal nerve (IX) and the aortic arch via the vagus (X) to the nucleus tractus solitarius in the medulla. When pressure rises, the walls stretch and firing rate increases; the medulla then raises parasympathetic output and lowers sympathetic output, slowing the heart and dilating vessels, so blood pressure falls.",
"This reflex responds within seconds to changes in pressure and is therefore a short-term regulator. On standing, blood pools in the legs, pressure at the carotid sinus falls, baroreceptor firing drops, and sympathetic activity rises, which restores pressure. If the reflex is slow, as in autonomic neuropathy or in older adults, orthostatic hypotension and fainting can occur. In chronic hypertension baroreceptors reset to the higher pressure, so they do not govern long-term levels."
],
points: [
"The carotid sinus afferent travels in the glossopharyngeal nerve, cranial nerve IX.",
"Aortic arch baroreceptors send signals through the vagus nerve, cranial nerve X.",
"Their afferent signals converge on the nucleus tractus solitarius in the medulla.",
"Falling pressure reduces baroreceptor firing and increases sympathetic outflow.",
"Baroreceptors reset in chronic hypertension, so they do not set long-term pressure."
],
miss: "Baroreceptors detect oxygen levels in the blood and adjust breathing rate accordingly.",
scn: { q: "A person presses firmly on the carotid sinus and heart rate falls. Pressure on the sinus was interpreted by the brain as what, and what resulted?", a: "As high blood pressure, so vagal output rose and sympathetic output fell, slowing the heart.", w: ["As low blood pressure, so sympathetic output rose and the heart slowed.", "As low oxygen, so chemoreceptors raised vagal output and slowed breathing.", "As high blood volume, so the kidneys released renin to slow the heart."] }
},
"nephron": {
more: [
"Each nephron begins with the renal corpuscle: the glomerulus, a tuft of capillaries, inside Bowman's capsule. Hydrostatic pressure drives plasma through a filtration barrier of fenestrated endothelium, basement membrane and podocytes, producing about 180 liters of filtrate daily. The proximal tubule then reabsorbs roughly two thirds of the sodium and water and nearly all glucose and amino acids, while the loop of Henle sets up the medullary gradient.",
"The distal tubule and collecting duct fine-tune the final urine under hormonal control. Aldosterone increases sodium reabsorption and potassium secretion, and antidiuretic hormone inserts aquaporin-2 channels so water can be reabsorbed. Only about 1 to 2 liters of urine are excreted per day. In diabetes mellitus, glucose exceeds the proximal tubule's transport maximum, so it appears in the urine and drags water with it, causing frequent urination."
],
points: [
"The glomerular filtration barrier includes podocytes, which normally block large proteins such as albumin.",
"The proximal tubule reabsorbs about two thirds of filtered sodium and water.",
"Aldosterone acts on the distal nephron to increase sodium reabsorption.",
"Antidiuretic hormone inserts aquaporin-2 channels into collecting duct cells.",
"Glucose appears in urine when blood levels exceed the tubular transport maximum."
],
miss: "Most water filtered by the nephron is excreted as urine, with little reabsorbed.",
scn: { q: "A patient lacks antidiuretic hormone action in the collecting duct, yet glomerular filtration is normal. What happens to urine volume and concentration?", a: "Large volumes of dilute urine, since the duct stays impermeable to water.", w: ["Small volumes of concentrated urine, since sodium is trapped in the medulla.", "Large volumes of concentrated urine, since filtration rate doubles.", "No urine, since filtrate cannot leave Bowman's capsule."] }
},
"starling forces": {
more: [
"Fluid movement across a capillary wall is described by the Starling equation: net filtration is proportional to (capillary hydrostatic pressure minus interstitial hydrostatic pressure) minus (capillary oncotic pressure minus interstitial oncotic pressure). In a typical systemic capillary, hydrostatic pressure falls from about 35 mmHg at the arterial end to 15 mmHg at the venous end, while plasma oncotic pressure, mostly due to albumin, stays near 25 mmHg. So fluid leaves at the arterial end and much returns at the venous end.",
"Not all filtered fluid returns; the excess, about 2 to 4 liters a day, is carried away by lymphatics. Edema results when this balance fails. Heart failure raises venous and capillary hydrostatic pressure, so fluid collects in the legs and lungs. Liver cirrhosis and nephrotic syndrome lower plasma albumin and oncotic pressure, causing ascites and generalized swelling. Lymphatic obstruction, as in filariasis, causes lymphedema, and inflammation increases capillary permeability."
],
points: [
"Plasma oncotic pressure is mainly generated by albumin, normally about 25 mmHg.",
"Lymphatic vessels return the filtered fluid that is not reabsorbed by capillaries.",
"Nephrotic syndrome causes edema through loss of albumin in urine.",
"Capillary hydrostatic pressure is higher at the arterial end than the venous end.",
"Inflammation causes edema partly by raising capillary permeability to proteins."
],
miss: "Capillaries reabsorb all the fluid they filter, so lymphatic vessels play no role in fluid balance.",
scn: { q: "A patient with severe liver failure has low plasma albumin. Capillary hydrostatic pressure is normal. Why does fluid accumulate in tissues?", a: "Lower plasma oncotic pressure weakens the inward pull, so net filtration exceeds lymphatic return.", w: ["Lower albumin raises hydrostatic pressure in the interstitium, pushing fluid outward.", "Lower albumin makes lymphatic vessels collapse, preventing any fluid filtration.", "Lower albumin increases venous pressure, which pushes fluid out of the veins."] }
},
"countercurrent exchange": {
more: [
"The loop of Henle works as a countercurrent multiplier. The thick ascending limb actively transports sodium, potassium and chloride out via the NKCC2 cotransporter but is impermeable to water, diluting the tubule fluid and making the medullary interstitium salty. The descending limb is permeable to water but not solutes, so water leaves and fluid becomes more concentrated as it descends. Repeating this along the loop creates an osmotic gradient from about 300 mOsm/L in the cortex to roughly 1200 mOsm/L at the papilla.",
"The vasa recta, hairpin capillaries running alongside the loops, act as a countercurrent exchanger that preserves the gradient by carrying away water and solutes without washing out the salt. Urea recycling in the inner medulla adds to the gradient. When antidiuretic hormone is present, collecting ducts become water-permeable and water follows the gradient, concentrating urine. Loop diuretics such as furosemide block NKCC2 and abolish the gradient, producing large volumes of urine."
],
points: [
"The thick ascending limb pumps out salt but is impermeable to water.",
"The descending limb is water-permeable, so its fluid becomes progressively more concentrated.",
"Vasa recta preserve the medullary gradient by exchanging solutes and water passively.",
"Furosemide blocks the NKCC2 cotransporter and weakens medullary concentration.",
"Urea recycling in the inner medulla contributes to the maximum osmotic gradient."
],
miss: "The descending limb of the loop actively pumps sodium out to build the medullary gradient.",
scn: { q: "Blood flow through the vasa recta is greatly increased by a drug. What happens to the medullary osmotic gradient and ability to concentrate urine?", a: "The gradient is washed out, so urine concentrating ability falls.", w: ["The gradient steepens, so urine becomes more concentrated than normal.", "The gradient is unchanged, because the vasa recta never contact the medulla.", "The gradient reverses, so the cortex becomes saltier than the papilla."] }
},
"frank-starling law": {
more: [
"The Frank-Starling mechanism reflects the length-tension relationship of cardiac sarcomeres. Greater venous return increases end-diastolic volume, stretching the fibers toward an optimal sarcomere length of about 2.2 micrometers. Stretch improves the overlap of actin and myosin and raises the sensitivity of troponin C to calcium, so more force is generated on the next beat. The result is that stroke volume rises with preload, balancing the outputs of the left and right ventricles from beat to beat.",
"It is intrinsic and does not depend on nerves or hormones, as shown in denervated transplanted hearts. During a deep breath, extra venous return to the right heart increases right-sided output and, a few beats later, left-sided output. In heart failure, the ventricle is overstretched and operates on the flattened or descending part of the curve, so adding more volume no longer raises output and fluid backs up into the lungs. Inotropic drugs shift the curve upward."
],
points: [
"Optimal cardiac sarcomere length for maximum force is about 2.2 micrometers.",
"Stretch increases troponin C sensitivity to calcium, strengthening the next contraction.",
"Preload is best represented by end-diastolic volume of the ventricle.",
"The mechanism works in transplanted denervated hearts, proving it is intrinsic.",
"Positive inotropes shift the Starling curve upward, increasing stroke volume at any preload."
],
miss: "The Frank-Starling law works because sympathetic nerves detect filling and stimulate stronger contractions.",
scn: { q: "A failing, overdistended ventricle is given extra intravenous fluid. Why might stroke volume fail to improve and lung congestion worsen?", a: "It operates on the flat or descending part of the curve, so extra filling adds pressure, not output.", w: ["Extra fluid reduces end-diastolic volume, so the ventricle fills less on each beat.", "Overstretch increases troponin sensitivity to calcium, causing excessive contraction and emptying.", "Extra fluid shortens sarcomeres below optimal length, which reduces venous return."] }
},
"diaphragm": {
more: [
"The diaphragm is a skeletal muscle attached to the lower ribs, sternum and lumbar vertebrae, with a central tendon at its dome. It is innervated by the phrenic nerve, from cervical roots C3, C4 and C5, so the saying goes that C3, 4, 5 keeps the diaphragm alive. On contraction, it descends about 1.5 cm in quiet breathing and up to 7 cm in deep breathing, increasing thoracic volume, lowering intrapleural pressure and drawing air in. Quiet exhalation is passive elastic recoil.",
"Because the phrenic nerve exits high in the neck, spinal injury above C3 causes respiratory failure, while injury below C5 spares the diaphragm. Irritation of the diaphragm can refer pain to the shoulder tip, as the phrenic nerve shares roots with shoulder skin sensation. A hiatal hernia occurs when part of the stomach protrudes through the esophageal opening. Hiccups are involuntary spasms with sudden glottis closure. Congenital diaphragmatic hernia can compress and underdevelop a fetal lung."
],
points: [
"The phrenic nerve arises from cervical spinal roots C3 to C5.",
"Quiet exhalation is passive and does not need diaphragm contraction.",
"Diaphragmatic irritation can cause referred pain at the shoulder tip.",
"The esophagus, aorta and inferior vena cava each pass through openings in the diaphragm.",
"Congenital diaphragmatic hernia can cause pulmonary hypoplasia in newborns."
],
miss: "The diaphragm contracts to push air out of the lungs during every exhalation.",
scn: { q: "A patient suffers a spinal cord injury completely severing the cord at C2. Why does breathing stop even though lungs and chest muscles are intact?", a: "Brainstem signals cannot reach the phrenic nerve roots at C3 to C5 below the injury.", w: ["The injury destroys the phrenic nerve cell bodies in the medulla.", "The lungs lose their elastic recoil, so inhaled air cannot be exhaled.", "The diaphragm is paralyzed because its muscle fibers receive blood only through C2."] }
},
"pulse": {
more: [
"The pulse is a pressure wave transmitted along arterial walls, not the movement of blood itself, which travels more slowly. When the left ventricle ejects blood, the aorta distends and recoils, and the wave travels at 5 to 10 meters per second, so it reaches the wrist after about a tenth of a second. Healthy adults at rest have rates of 60 to 100 beats per minute, while trained athletes often have lower rates, near 40 to 60, because of greater stroke volume and vagal tone.",
"Clinicians assess rate, rhythm and strength. An irregularly irregular pulse suggests atrial fibrillation. A weak, rapid pulse can indicate shock from blood loss, while a bounding pulse occurs with aortic regurgitation, where large stroke volume and rapid diastolic runoff widen the pulse pressure. Absent or reduced distal pulses suggest arterial occlusion, as in peripheral arterial disease. Common sites include radial, brachial, carotid, femoral and dorsalis pedis arteries."
],
points: [
"Pulse waves travel at roughly 5 to 10 meters per second, faster than blood flows.",
"An irregularly irregular pulse is characteristic of atrial fibrillation.",
"Pulse pressure is systolic pressure minus diastolic pressure.",
"Bounding pulses occur in aortic regurgitation due to widened pulse pressure.",
"Reduced pulses in the foot can indicate peripheral arterial disease."
],
miss: "The pulse you feel is the blood itself rushing from the heart to your wrist.",
scn: { q: "A trauma patient has a rapid, thready radial pulse and cool skin after heavy bleeding. What explains the fast but weak pulse?", a: "Low stroke volume reduces pulse pressure, while sympathetic activation raises heart rate to compensate.", w: ["High stroke volume widens pulse pressure, while vagal activity slows the heart.", "Excess blood volume stretches the arteries, while the heart rate drops to compensate.", "Arterial walls stiffen, which speeds the pressure wave and weakens ventricular contraction."] }
},
"cartilage": {
more: [
"Cartilage consists of chondrocytes sitting in lacunae within a firm gel-like matrix of type II collagen, proteoglycans such as aggrecan, and water. It is avascular, aneural and alymphatic, so chondrocytes receive nutrients by diffusion from the perichondrium or synovial fluid, and healing is slow. Three types exist: hyaline cartilage covers joint surfaces and forms the trachea rings and costal cartilages; elastic cartilage, in the ear and epiglottis, contains elastin; fibrocartilage, in the intervertebral discs and menisci, is rich in type I collagen.",
"Cartilage is the template for most of the skeleton: in endochondral ossification, a fetal cartilage model is replaced by bone, and the epiphyseal growth plates continue lengthening long bones through childhood. Osteoarthritis involves breakdown of articular cartilage, causing pain and stiffness, often in the knees and hips. Because articular cartilage is poorly repaired, damage can be permanent. Meniscal tears are common sports injuries; their inner two thirds have little blood supply and heal poorly."
],
points: [
"Articular cartilage is mostly hyaline cartilage rich in type II collagen.",
"Cartilage is avascular, so chondrocytes obtain nutrients by diffusion.",
"Menisci and intervertebral discs contain fibrocartilage with type I collagen.",
"Growth plates are cartilage zones that lengthen long bones until adolescence ends.",
"Aggrecan proteoglycans bind water, giving cartilage its compressive resilience."
],
miss: "Cartilage heals quickly because it has an abundant blood supply delivering repair cells.",
scn: { q: "Why does a tear in the inner portion of the knee meniscus usually fail to heal, whereas a tear in its outer rim often can?", a: "The inner portion is avascular, so repair cells and nutrients are not delivered, unlike the vascular outer rim.", w: ["The inner portion contains no collagen, so it cannot form a scar.", "The outer rim lacks blood vessels, so tears there heal by fluid diffusion alone.", "The inner portion has dense nerve supply, which inhibits chondrocyte division."] }
},
"marrow": {
more: [
"Bone marrow is the primary site of hematopoiesis in adults. Hematopoietic stem cells, held in niches near stromal cells and sinusoids, differentiate into all blood lineages, producing about 500 billion cells per day. Red marrow in the pelvis, vertebrae, sternum, ribs, skull and proximal femur and humerus is active in adults, while yellow marrow in the shafts of long bones is mostly fat. In infancy nearly all marrow is red, and conversion to yellow marrow occurs with age.",
"Marrow disease affects blood counts. In aplastic anemia the marrow fails and red cells, white cells and platelets all fall. Leukemias involve malignant marrow cells that crowd out normal ones. A bone marrow biopsy is often taken from the posterior iliac crest. Bone marrow transplantation replaces diseased hematopoietic cells with donor stem cells and requires close HLA matching to limit graft-versus-host disease. Erythropoietin from the kidney stimulates red cell production in marrow when oxygen is low."
],
points: [
"Erythropoietin from the kidney stimulates red cell production in marrow.",
"The posterior iliac crest is a common site for marrow biopsy.",
"Aplastic anemia causes low counts of red cells, white cells and platelets together.",
"Transplants need HLA matching to reduce graft-versus-host disease.",
"Yellow marrow can revert to red marrow in severe prolonged blood loss."
],
miss: "Adults have red marrow only in the hollow shafts of long bones, where all blood cells form.",
scn: { q: "A patient on chemotherapy that suppresses marrow stem cells develops infections, bleeding and fatigue. Which three cell lines are depleted?", a: "White cells, platelets and red cells, since all derive from marrow hematopoietic stem cells.", w: ["Only red cells, since white cells and platelets form in the thymus.", "White cells and platelets only, since red cells form in the spleen.", "Platelets and lymphocytes only, since the marrow makes no red cells."] }
},
"sarcomere": {
more: [
"A sarcomere stretches from one Z disc to the next. Thin filaments of actin attach to the Z discs, and thick filaments of myosin sit in the middle, anchored at the M line. Under the microscope, the dark A band is the full length of the thick filaments, the lighter I band contains only thin filaments, and the H zone holds only thick filaments. During contraction, the A band stays constant in length, while the I band and H zone shrink as the filaments slide.",
"Contraction begins when calcium binds troponin C, moving tropomyosin off the myosin-binding sites on actin. Myosin heads, charged by ATP hydrolysis, bind actin, perform the power stroke, and release when new ATP binds. After death, ATP depletion leaves heads attached, causing rigor mortis. Titin, a giant elastic protein, keeps filaments centered and provides passive tension. Duchenne muscular dystrophy results from absent dystrophin, which links sarcomere forces to the membrane, causing fragility."
],
points: [
"The A band length equals thick filament length and does not change in contraction.",
"Calcium binds troponin C to move tropomyosin away from actin binding sites.",
"Titin provides passive elasticity and keeps thick filaments centered in the sarcomere.",
"ATP binding, not hydrolysis, detaches the myosin head from actin.",
"Rigor mortis occurs because ATP is depleted and myosin heads stay bound."
],
miss: "During contraction the actin and myosin filaments themselves shorten to pull the Z discs together.",
scn: { q: "A muscle is stretched until thick and thin filaments barely overlap. Why does its maximal active force drop sharply?", a: "Few myosin heads can reach actin, so fewer cross-bridges can form.", w: ["Calcium cannot bind troponin once the sarcomere is stretched beyond resting length.", "The thick filaments shorten, which removes the A band entirely.", "ATP cannot bind myosin when the Z discs are far apart."] }
},
"cardiac output": {
more: [
"Cardiac output equals heart rate multiplied by stroke volume. Stroke volume depends on preload (end-diastolic volume), afterload (the pressure the ventricle must overcome), and contractility. At rest, about 70 beats per minute and 70 mL per beat give about 5 L/min, roughly the total blood volume. In strenuous exercise, trained athletes can reach 25 to 35 L/min, since heart rate may rise to about 190 and stroke volume may rise above 150 mL.",
"Output must also match the venous return in the steady state, so conditions that alter either side shift the whole circuit. Sympathetic stimulation raises rate and contractility, while vagal input lowers rate. In hemorrhage, preload falls and so does output. In heart failure, reduced contractility lowers stroke volume, and the cardiac index, output divided by body surface area (normally about 2.5 to 4 L/min/m2), is used to compare patients. Fick's principle can estimate output from oxygen uptake."
],
points: [
"Cardiac index is cardiac output divided by body surface area.",
"Sympathetic stimulation raises both heart rate and contractility.",
"In steady state, cardiac output equals venous return.",
"Fick's principle estimates output from oxygen consumption and arteriovenous oxygen difference.",
"Increased afterload, as in aortic stenosis, can reduce stroke volume."
],
miss: "Cardiac output rises in exercise only because heart rate increases; stroke volume stays constant.",
scn: { q: "A severe bleed halves venous return but heart rate rises. Why may cardiac output still fall despite the faster rate?", a: "Lower preload sharply reduces stroke volume, which can outweigh the gain from heart rate.", w: ["Lower preload increases stroke volume by Frank-Starling, which cancels the faster rate.", "The faster rate shortens systole, which empties the ventricles completely each beat.", "Blood loss increases afterload, which raises stroke volume and output."] }
},
"surfactant": {
more: [
"Pulmonary surfactant is a mix of about 90 percent lipids, mainly dipalmitoylphosphatidylcholine, and 10 percent proteins, including SP-A to SP-D. It is secreted by type II pneumocytes and forms a monolayer at the air-liquid interface. By interrupting the cohesive hydrogen bonds between water molecules, it lowers surface tension. By the law of Laplace, pressure in a bubble equals twice the surface tension divided by radius, so without surfactant small alveoli would empty into larger ones.",
"Surfactant production rises late in gestation, stimulated by cortisol, and is usually adequate by about 34 to 36 weeks. Premature infants may develop neonatal respiratory distress syndrome, with stiff, collapsed alveoli, labored breathing and a ground-glass appearance on chest imaging. Treatment includes antenatal corticosteroids for mothers at risk of preterm delivery, exogenous surfactant given into the airway, and ventilatory support. Surfactant also increases lung compliance, so breathing takes less muscular work."
],
points: [
"Type II pneumocytes synthesize and secrete surfactant.",
"Dipalmitoylphosphatidylcholine is the main active lipid in surfactant.",
"Surfactant increases lung compliance, reducing the work of breathing.",
"Antenatal corticosteroids hasten fetal lung maturation and surfactant production.",
"Without surfactant, small alveoli tend to collapse into larger neighbors by Laplace's law."
],
miss: "Surfactant raises surface tension in the alveoli so that they recoil and expel air.",
scn: { q: "A premature infant with too little surfactant has stiff lungs and collapsed alveoli. Why does each breath take more effort?", a: "Higher surface tension lowers compliance, so more pressure is needed to reopen alveoli.", w: ["Higher surface tension increases compliance, so the lungs overinflate and trap air.", "Lower surface tension makes alveoli recoil, which demands extra effort to inhale.", "The infant's diaphragm cannot contract without surfactant to lubricate it."] }
}
})
Object.assign(LONG, {
 "neuron": {
  "more": [
   "Neurons are specialized for rapid communication. Dendrites, often studded with tiny spines, collect inputs from thousands of other cells and pass the summed voltage to the axon hillock, where the decision to fire is made. An axon may be a fraction of a millimeter long or more than a meter, as in motor neurons reaching the foot. Axon terminals then release neurotransmitter onto targets, which may be other neurons, muscle fibers or glands.",
   "The human brain contains roughly 86 billion neurons, plus a comparable number of glial cells that support, insulate and clean up after them. Neurons come in sensory, motor and interneuron types, and they are largely post-mitotic, so most are not replaced when lost. This limited regeneration explains why stroke or spinal cord injury often causes lasting deficits, while adult neurogenesis in regions such as the hippocampus remains modest and debated in humans."
  ],
  "points": [
   "Sensory neurons carry information toward the central nervous system; motor neurons carry commands out to muscles and glands.",
   "Interneurons, the most numerous type, connect neurons within the brain and spinal cord.",
   "Most mature neurons no longer divide, so lost neurons are generally not replaced.",
   "Dendritic spines are the main postsynaptic sites where excitatory inputs arrive.",
   "The axon hillock, with dense voltage-gated sodium channels, usually has the lowest threshold for firing."
  ],
  "miss": "Neurons are the only cells in the brain, and glia are just passive filler tissue.",
  "scn": {
   "q": "A toxin blocks voltage-gated sodium channels at the axon hillock but leaves dendrites and synaptic receptors intact. What happens to a neuron receiving strong excitatory input?",
   "a": "Dendrites still depolarize, but no spikes are initiated, so the axon sends no output.",
   "w": [
    "Dendritic inputs are blocked, so the cell body stays silent and never depolarizes at all.",
    "Spikes begin in the dendrites instead and travel normally to the axon terminals.",
    "The neuron fires continuously because inhibitory synaptic signals can no longer reach it."
   ]
  }
 },
 "synapse": {
  "more": [
   "At a chemical synapse, an arriving action potential opens voltage-gated calcium channels in the presynaptic terminal. Calcium entry triggers vesicles loaded with neurotransmitter to fuse with the membrane via SNARE proteins and release their contents into a cleft only about 20 nanometers wide. Transmitter diffuses across in well under a millisecond and binds receptors on the postsynaptic membrane, producing a brief excitatory or inhibitory change in voltage.",
   "Signaling ends when transmitter is cleared by reuptake transporters, enzymatic breakdown such as acetylcholinesterase splitting acetylcholine, or diffusion away. Many drugs act here: SSRIs block serotonin reuptake, and nerve agents inhibit acetylcholinesterase, causing muscles to be overstimulated. Electrical synapses, built from gap junctions, also exist and pass current directly and faster, but chemical synapses dominate because they can amplify, invert and modify signals, which underlies learning."
  ],
  "points": [
   "Calcium influx, not the action potential itself, is the direct trigger for vesicle release.",
   "Botulinum toxin cleaves SNARE proteins, blocking acetylcholine release and causing paralysis.",
   "Synaptic transmission is usually one-way: presynaptic release, postsynaptic receptors.",
   "A synaptic delay of roughly 0.5 to 1 millisecond occurs at chemical synapses.",
   "Electrical synapses use gap junctions, allow two-way current flow and have almost no delay."
  ],
  "miss": "Neurotransmitters travel along the axon as electrical impulses to reach the next neuron.",
  "scn": {
   "q": "A drug blocks presynaptic voltage-gated calcium channels but does not affect action potentials in the axon. What happens to transmission at the synapse?",
   "a": "Spikes still arrive, but vesicles do not fuse, so little transmitter is released.",
   "w": [
    "Action potentials fail to reach the terminal, so the axon itself becomes silent.",
    "Transmitter is released normally, but postsynaptic receptors cannot bind it.",
    "Vesicles fuse spontaneously and release excessive transmitter with every spike."
   ]
  }
 },
 "neurotransmitter": {
  "more": [
   "Neurotransmitters are synthesized in neurons, stored in vesicles and released when calcium enters the terminal. Their effect depends on the receptor, not the molecule alone. Ionotropic receptors, such as the AMPA receptor for glutamate or GABA-A, are ion channels that act in milliseconds. Metabotropic receptors act through G-proteins and second messengers, producing slower, longer-lasting modulation. The same transmitter, like acetylcholine, excites skeletal muscle through nicotinic receptors yet slows the heart through muscarinic receptors.",
   "Clinical relevance is large. Parkinson's disease involves loss of dopamine neurons in the substantia nigra, treated with the precursor L-DOPA. Benzodiazepines enhance GABA-A receptor action, producing sedation, while low serotonin signaling is linked to depression, which SSRIs target. Myasthenia gravis arises when antibodies attack acetylcholine receptors at the neuromuscular junction. Transmitter action is terminated by reuptake, enzymatic degradation or diffusion, which sets how long each signal lasts."
  ],
  "points": [
   "Glutamate is the main excitatory transmitter; GABA is the main inhibitory transmitter in the adult brain.",
   "Acetylcholine is the transmitter at the vertebrate neuromuscular junction.",
   "Ionotropic receptors work within milliseconds; metabotropic receptors act more slowly via G-proteins.",
   "Reuptake transporters and enzymes such as MAO or acetylcholinesterase terminate transmitter signals.",
   "Neuropeptides like substance P and endorphins are released from dense-core vesicles, often after high-frequency firing."
  ],
  "miss": "Each neurotransmitter is inherently excitatory or inhibitory regardless of which receptor it binds.",
  "scn": {
   "q": "Acetylcholine speeds skeletal muscle contraction yet slows heart rate. Both effects occur with the identical molecule. What best explains this?",
   "a": "Different receptor subtypes, nicotinic in muscle and muscarinic in heart, couple to different effects.",
   "w": [
    "Acetylcholine is chemically altered in the heart into an inhibitory molecule.",
    "Heart neurons release a different transmitter that merely resembles acetylcholine.",
    "Muscle cells lack reuptake, so acetylcholine accumulates and excites them more."
   ]
  }
 },
 "hippocampus": {
  "more": [
   "The hippocampus, a seahorse-shaped structure folded into the medial temporal lobe, is essential for forming new declarative memories, meaning facts and events. Information flows from the entorhinal cortex into the dentate gyrus, then through CA3 and CA1 subfields and back out. Patient H.M., whose hippocampi were removed in 1953 to treat epilepsy, could not form new explicit memories yet retained old ones and could still learn motor skills, showing memory has separate systems.",
   "The hippocampus also supports spatial navigation. Place cells fire when an animal occupies a particular location, and the discovery of these cells earned a share of the 2014 Nobel Prize. London taxi drivers show enlarged posterior hippocampi after years of learning the city. It is vulnerable to oxygen loss, chronic stress hormones and early Alzheimer's disease, which is why disorientation and trouble recalling recent events are often first signs."
  ],
  "points": [
   "H.M. retained procedural learning, such as mirror drawing, despite lacking new explicit memories.",
   "Place cells in the hippocampus fire at specific locations; grid cells are found in the neighboring entorhinal cortex.",
   "CA1 neurons are especially sensitive to ischemia, dying after temporary loss of blood flow.",
   "The dentate gyrus is one of few adult brain sites with reported neurogenesis.",
   "Old memories are gradually consolidated into neocortex, making them less hippocampus-dependent over time."
  ],
  "miss": "The hippocampus is the permanent storage site where all long-term memories are kept.",
  "scn": {
   "q": "A patient with bilateral hippocampal damage can recite her childhood home address and ride a bicycle, but cannot recall breakfast today. Which explanation fits?",
   "a": "Consolidated old memories and procedural skills rely on other regions; new explicit memories need the hippocampus.",
   "w": [
    "Old memories are stored in the hippocampus, while recent ones are held in the cerebellum.",
    "Motor skills and facts share one system, so damage should have erased both equally.",
    "The hippocampus stores only emotional memories, so factual recall is unaffected by damage."
   ]
  }
 },
 "action potential": {
  "more": [
   "At rest a neuron sits near -70 millivolts. When input depolarizes the axon hillock to threshold, about -55 millivolts, voltage-gated sodium channels open and sodium rushes in, driving the membrane toward +30 millivolts. Within roughly a millisecond these channels inactivate and voltage-gated potassium channels open, so potassium leaves and the membrane repolarizes, often briefly overshooting into hyperpolarization. The sodium-potassium pump later restores ion gradients, though it is not needed for each individual spike.",
   "Because sodium channels are inactivated just after firing, a refractory period prevents backward travel and limits maximum firing rates to about a few hundred hertz. The spike is all-or-none, so stimulus strength is encoded by firing frequency, not spike size. Local anesthetics like lidocaine block sodium channels, and tetrodotoxin from pufferfish does likewise, silencing spikes. Spikes regenerate at each patch of membrane, so the signal does not fade over distance."
  ],
  "points": [
   "Threshold is usually near -55 millivolts; stronger stimuli above threshold do not make bigger spikes.",
   "Sodium channel inactivation causes the absolute refractory period, enforcing one-way propagation.",
   "Tetrodotoxin and lidocaine block voltage-gated sodium channels, preventing spike generation.",
   "Potassium efflux repolarizes the membrane; delayed closure produces afterhyperpolarization.",
   "Intensity of a stimulus is coded by firing rate and the number of neurons recruited."
  ],
  "miss": "A stronger stimulus produces a larger action potential, like turning up a volume knob.",
  "scn": {
   "q": "A drug prevents voltage-gated sodium channels from inactivating but leaves other channels intact. What would happen to the action potential?",
   "a": "Repolarization is delayed and the spike is prolonged, with abnormal refractory behavior and repetitive firing.",
   "w": [
    "The spike becomes smaller because sodium cannot enter, but it recovers more quickly.",
    "Potassium channels open earlier, so the spike is shorter and the neuron fires less.",
    "The resting potential becomes more negative, so threshold is never reached."
   ]
  }
 },
 "myelin": {
  "more": [
   "Myelin is formed by oligodendrocytes in the central nervous system and Schwann cells in peripheral nerves, each wrapping its membrane around an axon many times. This insulation raises membrane resistance and lowers capacitance, so current spreads farther along the axon. Voltage-gated sodium channels cluster at nodes of Ranvier, spaced about a millimeter apart, so spikes regenerate only there. Conduction can reach about 100 meters per second, compared with around 1 meter per second in thin unmyelinated fibers.",
   "Loss of myelin disrupts timing and can block conduction. In multiple sclerosis the immune system attacks central myelin, producing vision problems, weakness and numbness. Guillain-Barre syndrome attacks peripheral myelin, causing ascending weakness that often recovers because Schwann cells can remyelinate. Myelin also makes white matter look pale. Myelination continues into the twenties in the prefrontal cortex, which parallels maturation of judgment and impulse control."
  ],
  "points": [
   "Oligodendrocytes myelinate several axons each; a Schwann cell myelinates a segment of only one axon.",
   "Sodium channels are concentrated at nodes of Ranvier, not under the myelin sheath.",
   "Myelin increases conduction speed without requiring a larger axon diameter, saving space and energy.",
   "White matter appears pale because of its high lipid content in myelin.",
   "Peripheral myelin can regenerate more readily than central myelin after damage."
  ],
  "miss": "Myelin speeds signals because it conducts electricity better than the bare axon membrane does.",
  "scn": {
   "q": "In a demyelinating disease, an axon's internodes lose their insulation but nodes of Ranvier remain. Why does conduction slow or fail?",
   "a": "Current leaks out across exposed membrane, so depolarization falls short of threshold at the next node.",
   "w": [
    "Nodes lose their sodium channels immediately, so no spikes can ever form.",
    "Exposed axons conduct current faster, so signals arrive too early and are rejected.",
    "Potassium pumps stop working, so the membrane cannot reach resting potential."
   ]
  }
 },
 "neuroplasticity": {
  "more": [
   "Neuroplasticity operates at several scales. At the synapse, activity strengthens or weakens connections through changes in receptor number and spine structure. At larger scales, cortical maps reorganize: in blind individuals, visual cortex is recruited for touch and hearing, and violinists show an expanded cortical representation of the fingering hand. After a stroke, rehabilitation such as constraint-induced movement therapy exploits this to help surrounding regions assume lost function.",
   "Plasticity is strongest during critical periods in early life. Covering one eye of a kitten during a critical window permanently reduces cortical responses to that eye, and children with untreated amblyopia show similar loss. Adults remain plastic, as shown by gains in the hippocampus with learning, but change is slower and more limited. Plasticity can also be maladaptive: phantom limb pain is linked to cortical remapping after amputation."
  ],
  "points": [
   "Hubel and Wiesel's monocular deprivation experiments revealed critical periods in visual cortex development.",
   "Phantom limb sensations are partly linked to neighboring cortical areas invading a deprived region.",
   "Constraint-induced therapy forces use of an affected limb to drive recovery after stroke.",
   "Plasticity includes both strengthening and weakening of synapses, plus pruning of unused connections.",
   "Plasticity can be maladaptive, as in chronic pain and addiction."
  ],
  "miss": "The brain stops being plastic after childhood, so adults cannot form new connections.",
  "scn": {
   "q": "After an arm amputation, touching the face evokes sensations in the missing hand. What mechanism best explains this?",
   "a": "Deprived hand cortex is taken over by neighboring face representation, so facial input activates hand areas.",
   "w": [
    "Cut nerve endings regrow into the face, directly carrying hand signals to the cortex.",
    "The spinal cord stores hand memories and replays them whenever any touch occurs.",
    "New neurons replace the lost hand and make functional connections to the face."
   ]
  }
 },
 "long-term potentiation": {
  "more": [
   "LTP was first described in 1973 in the rabbit hippocampus by Bliss and Lomo. In the classic form at CA3-to-CA1 synapses, glutamate binds AMPA receptors, but the NMDA receptor is blocked by magnesium until the cell is strongly depolarized. When pre- and postsynaptic activity coincide, magnesium is expelled, calcium enters through NMDA receptors and activates kinases such as CaMKII, which insert more AMPA receptors, enlarging the response.",
   "Early LTP lasts hours and relies on modifying existing proteins, while late LTP lasts days or longer and requires new gene expression and protein synthesis, often involving CREB. The opposite process, long-term depression, weakens synapses after low-frequency stimulation. Blocking NMDA receptors in the hippocampus impairs spatial learning in rats, linking LTP to memory. Its coincidence-detecting property underlies Hebb's idea, although a causal link to memory in humans remains inferred."
  ],
  "points": [
   "NMDA receptors act as coincidence detectors, needing both glutamate binding and postsynaptic depolarization.",
   "Calcium entry through NMDA receptors activates CaMKII, increasing AMPA receptor insertion.",
   "Late-phase LTP requires protein synthesis; early-phase LTP does not.",
   "Long-term depression weakens synapses and is triggered by lower, prolonged calcium rises.",
   "Blocking NMDA receptors with AP5 prevents induction of LTP but not already established potentiation."
  ],
  "miss": "LTP works by making presynaptic neurons fire faster after repeated stimulation of the axon.",
  "scn": {
   "q": "Researchers apply glutamate to a CA1 neuron held at strongly negative voltage while pairing it with no depolarization. Why is LTP unlikely to occur?",
   "a": "Magnesium still blocks NMDA receptors, so little calcium enters to trigger potentiation.",
   "w": [
    "AMPA receptors cannot bind glutamate at negative voltage, so no current flows.",
    "Glutamate is destroyed immediately, so it cannot reach postsynaptic receptors.",
    "Potassium channels open, causing permanent hyperpolarization that erases existing synapses."
   ]
  }
 },
 "default mode network": {
  "more": [
   "The default mode network was identified when imaging studies noticed that certain regions consistently decrease activity during demanding external tasks. Its core hubs include the medial prefrontal cortex, the posterior cingulate cortex and precuneus, and the angular gyrus, with hippocampal involvement. It is active during autobiographical memory, imagining the future, social reasoning and mind wandering, suggesting a role in constructing internal mental models of the self and others.",
   "Activity in the default mode network is typically anticorrelated with attention-demanding networks, so it quiets when you focus on a task. Alterations are linked to disease: amyloid deposits in Alzheimer's disease appear preferentially in these regions, and depression is associated with excessive internal focus and altered connectivity. Meditation experience has been reported to reduce activity in the network. It uses a large share of brain energy, even at rest, indicating the brain is never truly idle."
  ],
  "points": [
   "Hubs include the medial prefrontal cortex, posterior cingulate and precuneus, and angular gyrus.",
   "Its activity is typically anticorrelated with the frontoparietal attention network during tasks.",
   "Early amyloid deposition in Alzheimer's disease overlaps heavily with default mode regions.",
   "Mind wandering and imagining the future both engage this network.",
   "It was discovered through task-induced deactivations seen in PET and fMRI studies."
  ],
  "miss": "The default mode network is a sign the brain is idle and doing nothing when at rest.",
  "scn": {
   "q": "A participant switches from daydreaming to solving a hard arithmetic problem during fMRI. What typical change occurs in default mode regions?",
   "a": "Their activity decreases while frontoparietal control regions become more active.",
   "w": [
    "Their activity rises sharply as the brain recruits self-referential thinking to solve problems.",
    "Activity stays unchanged because the network is independent of cognitive demands.",
    "The regions shut off completely and receive no blood flow during the task."
   ]
  }
 },
 "glymphatic system": {
  "more": [
   "The glymphatic system, described by Maiken Nedergaard's group in 2012, is a brain-wide network in which cerebrospinal fluid flows along spaces around arteries, mixes with interstitial fluid through aquaporin-4 water channels on astrocyte endfeet, and exits along veins. This flow carries away metabolic waste, including beta-amyloid and tau, that the brain lacks conventional lymphatic vessels to remove. The name combines glia and lymphatic.",
   "In mice, interstitial space expands by roughly 60 percent during sleep or anesthesia, and clearance of injected amyloid roughly doubles. Slow-wave sleep appears to drive pulsatile CSF flow, and noradrenaline levels falling during sleep help the expansion. Chronic sleep loss might raise amyloid accumulation, though the human evidence is still developing and the details are debated. Head injury and aging reduce glymphatic function, and meningeal lymphatic vessels connect the brain's drainage to cervical lymph nodes."
  ],
  "points": [
   "Aquaporin-4 channels on astrocyte endfeet are essential for fluid exchange in the glymphatic pathway.",
   "Low noradrenergic tone during sleep helps widen the extracellular space in mice.",
   "Waste drains toward meningeal lymphatics and cervical lymph nodes.",
   "Sleeping on the side has been suggested to enhance clearance in rodent studies.",
   "The system depends on glial cells, which is why it carries the name glymphatic."
  ],
  "miss": "The brain clears waste through conventional lymphatic vessels running throughout the brain tissue itself.",
  "scn": {
   "q": "Mice lacking aquaporin-4 in astrocyte endfeet are given amyloid injections. How would clearance compare with normal mice, and why?",
   "a": "Clearance is reduced, since fluid exchange between CSF and interstitial space is impaired.",
   "w": [
    "Clearance is faster, since amyloid no longer competes with water movement.",
    "Clearance is unchanged, because neurons break down amyloid inside the cell.",
    "Clearance occurs only during wakefulness, since aquaporin-4 is active only then."
   ]
  }
 },
 "cerebellum": {
  "more": [
   "The cerebellum, sitting beneath the occipital lobes, holds about 80 percent of the brain's neurons, mostly tiny granule cells. Its large Purkinje cells receive inputs from tens of thousands of parallel fibers and a single climbing fiber, and provide inhibitory output to deep cerebellar nuclei. By comparing intended movement with sensory feedback, it computes error signals and adjusts timing and force, which lets motor skills become smooth with practice.",
   "Cerebellar damage produces ataxia, an unsteady, wide-based gait, intention tremor that worsens approaching a target, and dysmetria, in which reaching overshoots or undershoots. Alcohol intoxication transiently impairs it, which explains the sobriety field test. Importantly, damage appears on the same side as the lesion. The cerebellum also contributes to language, attention and emotion, as seen in cerebellar cognitive affective syndrome."
  ],
  "points": [
   "Cerebellar lesions cause deficits on the same side of the body, unlike the cerebral cortex.",
   "Purkinje cells are the sole output of the cerebellar cortex and are inhibitory (GABA).",
   "Intention tremor appears during movement, unlike Parkinsonian tremor, which appears at rest.",
   "Climbing-fiber input from the inferior olive signals motor errors and drives learning.",
   "It contributes to classical eyeblink conditioning, a standard model of motor learning."
  ],
  "miss": "The cerebellum initiates voluntary movements, and its damage causes paralysis of the limbs.",
  "scn": {
   "q": "A patient reaches for a cup, overshoots, then oscillates while correcting, and has normal strength. Which structure is most likely damaged?",
   "a": "The cerebellum, which compares intended and actual movement to fine-tune timing and force.",
   "w": [
    "The primary motor cortex, which would cause weakness and paralysis of the limb.",
    "The substantia nigra, which would cause tremor at rest and slowed movement.",
    "The hippocampus, which would impair new memory but preserve reaching."
   ]
  }
 },
 "dopamine": {
  "more": [
   "Dopamine is made from tyrosine, converted to L-DOPA and then dopamine, and acts mainly through G-protein-coupled receptors in the D1 and D2 families. Three pathways stand out: the nigrostriatal pathway for movement, the mesolimbic pathway from the ventral tegmental area to nucleus accumbens for reward, and the mesocortical pathway for executive function. Schultz's recordings showed neurons firing for unexpected rewards and dipping when expected rewards fail, encoding prediction error.",
   "Loss of nigrostriatal neurons causes Parkinson's disease, with tremor, rigidity and slow movement, treated with L-DOPA, which can cross the blood-brain barrier unlike dopamine. Excess mesolimbic signaling is implicated in psychosis, and most antipsychotics block D2 receptors, sometimes causing parkinsonian side effects. Cocaine and amphetamine raise synaptic dopamine by blocking or reversing its transporter, which helps explain their reinforcing and addictive properties."
  ],
  "points": [
   "Dopamine neurons fire most for unexpected rewards, and pause when an expected reward is omitted.",
   "L-DOPA is given because dopamine itself cannot cross the blood-brain barrier.",
   "Most antipsychotic drugs block D2 receptors, which can cause movement side effects.",
   "Cocaine blocks the dopamine transporter; amphetamine also reverses it and promotes release.",
   "Parkinson's symptoms appear after about 60 to 80 percent of nigrostriatal dopamine terminals are lost."
  ],
  "miss": "Dopamine is simply the brain's pleasure chemical, released only when something feels good.",
  "scn": {
   "q": "A monkey reliably gets juice after a cue. One day the juice is withheld. What happens to dopamine neuron firing at the expected time?",
   "a": "Firing dips below baseline, signaling a negative reward prediction error.",
   "w": [
    "Firing surges higher, because the missing reward increases craving.",
    "Firing is unchanged, because dopamine encodes only pleasure actually experienced.",
    "Firing stops permanently, because the cue-reward association is erased instantly."
   ]
  }
 }
})
const MM1 = {
  more: [
    "Leonor Michaelis and Maud Menten proposed in 1913 that an enzyme E binds substrate S reversibly to form a complex ES, which then yields product P and free enzyme. Assuming ES stays at steady state, the initial velocity is v = Vmax[S]/(Km + [S]). At low substrate the curve is nearly linear, because most enzyme is free. At high substrate it flattens toward Vmax as every active site becomes occupied, producing a rectangular hyperbola.",
    "Km equals the substrate concentration at which v is half of Vmax, so it is a rough inverse indicator of affinity: a low Km means the enzyme saturates easily. Vmax equals kcat times total enzyme concentration, so doubling enzyme doubles Vmax but leaves Km unchanged. Hexokinase, with a Km for glucose near 0.1 mM, works at blood sugar levels, whereas liver glucokinase has a Km near 10 mM and responds to rising glucose after meals.",
    "Inhibitors change the apparent parameters in diagnostic ways. A competitive inhibitor such as methotrexate against dihydrofolate reductase raises apparent Km without changing Vmax, and excess substrate can overcome it. A noncompetitive inhibitor lowers Vmax while Km stays the same. Plotting 1/v against 1/[S] in a Lineweaver-Burk plot straightens the hyperbola and makes these patterns easy to read, though nonlinear fitting is statistically better for real data."
  ],
  points: [
    "kcat, the turnover number, is Vmax divided by total enzyme concentration.",
    "kcat/Km measures catalytic efficiency and can approach the diffusion limit near 10^8 to 10^9 per molar per second.",
    "At [S] = 9 Km, velocity reaches about 90 percent of Vmax.",
    "Allosteric enzymes typically give sigmoidal curves and do not follow simple Michaelis-Menten behavior.",
    "Uncompetitive inhibitors lower both apparent Vmax and apparent Km, giving parallel Lineweaver-Burk lines."
  ],
  miss: "Km is the substrate concentration at which an enzyme reaches its maximum velocity.",
  scn: {
    q: "An enzyme assay gives the same Vmax with and without an inhibitor, but the apparent Km doubles with the inhibitor present. What does this indicate about the inhibitor, and how could you reduce its effect?",
    a: "Competitive inhibition; raising substrate concentration outcompetes the inhibitor at the active site.",
    w: [
      "Noncompetitive inhibition; raising substrate concentration restores the lost maximum velocity.",
      "Uncompetitive inhibition; the inhibitor binds only the enzyme-substrate complex and cannot be overcome.",
      "Irreversible inhibition; adding more substrate permanently removes the covalently bound inhibitor."
    ]
  }
};

Object.assign(LONG, {
  'enzyme': {
    more: [
      "Enzymes lower the activation energy of a reaction by stabilizing its transition state, not by changing the overall free energy change or the equilibrium position. Within the active site, residues position substrates, strain bonds, donate or accept protons, or form temporary covalent intermediates. Chymotrypsin, for example, uses a Ser-His-Asp catalytic triad to attack peptide bonds, speeding hydrolysis by a factor of roughly 10^9 compared with the uncatalyzed reaction at neutral pH.",
      "Most enzymes are proteins, though some RNAs, called ribozymes, also catalyze reactions, as in the ribosome. Many require cofactors: metal ions such as Zn2+ in carbonic anhydrase, or organic coenzymes such as NAD+, often derived from vitamins. Activity depends on temperature and pH because folding and ionization of key residues matter. Human pepsin works near pH 2 in the stomach, while trypsin works near pH 8 in the small intestine.",
      "Enzymes are highly specific, a property described by the lock-and-key and induced-fit models, in which binding reshapes the active site around the substrate. Cells control them by regulating gene expression, covalent modification, and allosteric effectors. Clinically, many drugs are enzyme inhibitors: statins inhibit HMG-CoA reductase to lower cholesterol, and penicillin blocks the bacterial transpeptidase that cross-links cell walls. Raised blood levels of enzymes like troponin-associated creatine kinase can signal tissue damage."
    ],
    points: [
      "Enzymes are not consumed in the reaction and can be reused thousands to millions of times.",
      "A catalyst accelerates both forward and reverse reactions equally, leaving the equilibrium constant unchanged.",
      "Induced fit means substrate binding changes enzyme shape, improving complementarity to the transition state.",
      "Heat denaturation destroys activity by unfolding the protein, usually irreversibly above about 60 degrees Celsius for human enzymes.",
      "Isozymes catalyze the same reaction but differ in sequence and kinetic or regulatory properties."
    ],
    miss: "Enzymes make nonspontaneous reactions spontaneous by supplying energy to the reaction.",
    scn: {
      q: "A mutation replaces the active-site histidine of an enzyme with alanine, yet substrate still binds normally. Predict the effect on the reaction and on its equilibrium position.",
      a: "Rate drops sharply because catalysis is lost, but the equilibrium constant remains unchanged.",
      w: [
        "Rate is unchanged, but equilibrium shifts toward substrate because binding no longer occurs.",
        "Rate drops sharply and equilibrium shifts toward substrate because less product forms.",
        "Rate rises because alanine is smaller, and equilibrium shifts toward product."
      ]
    }
  },
  'atp': {
    more: [
      "Adenosine triphosphate consists of adenine, ribose, and three phosphate groups. Hydrolysis of the terminal phosphoanhydride bond to give ADP and inorganic phosphate has a standard free energy change near -30.5 kJ/mol, and about -50 kJ/mol under actual cellular conditions where ATP is kept far above equilibrium relative to ADP. This large negative value comes partly from charge repulsion among the phosphates and from resonance stabilization and solvation of the products.",
      "ATP drives otherwise unfavorable processes by energetic coupling, usually by transferring a phosphate to an intermediate. Hexokinase phosphorylates glucose, and the Na+/K+ pump phosphorylates itself to change conformation and move 3 Na+ out and 2 K+ in. Myosin uses ATP binding and hydrolysis to cycle between actin-bound and detached states in muscle contraction. A human turns over roughly their own body weight of ATP each day.",
      "Cells do not store much ATP, only a few seconds' worth, so they regenerate it continuously. Oxidative phosphorylation makes most of it, about 28 to 32 molecules per glucose, while glycolysis gives 2 by substrate-level phosphorylation. In muscle, creatine phosphate rapidly rephosphorylates ADP. After death, ATP depletion prevents myosin detaching from actin, producing rigor mortis."
    ],
    points: [
      "ATP is often kept at a ratio far above its equilibrium with ADP and Pi, which increases its driving force.",
      "Mg2+ binds ATP's phosphates, and the Mg-ATP complex is the true substrate for most kinases.",
      "ATP is also a precursor for RNA synthesis and for the second messenger cyclic AMP.",
      "Substrate-level phosphorylation makes ATP without the electron transport chain, as in the pyruvate kinase step.",
      "Some processes use GTP, such as the succinyl-CoA synthetase step and ribosomal translocation."
    ],
    miss: "ATP stores energy in a high-energy bond that releases energy as the bond itself breaks.",
    scn: {
      q: "Cyanide blocks cytochrome c oxidase, halting the electron transport chain. A cell with plenty of glucose still loses most of its ATP production. Why does glycolysis fail to compensate?",
      a: "Glycolysis yields only about 2 ATP per glucose and stalls once NAD+ regeneration is limited.",
      w: [
        "Glycolysis requires oxygen directly as an electron acceptor at its first step.",
        "Glycolysis produces ATP only through the proton gradient, which cyanide collapses.",
        "Glucose cannot enter cells when the electron transport chain is blocked."
      ]
    }
  },
  'amino acid': {
    more: [
      "An amino acid has a central alpha carbon bonded to an amino group, a carboxyl group, a hydrogen, and a variable side chain (R group). At physiological pH the amino group is protonated and the carboxyl deprotonated, giving a zwitterion. Twenty standard amino acids are encoded by the genetic code. All except glycine are chiral, and proteins use only L-amino acids, which is critical to forming regular secondary structure.",
      "Side chains determine behavior. Leucine and valine are hydrophobic and cluster in protein cores; lysine and arginine are positively charged; aspartate and glutamate are negatively charged; serine and threonine are polar with hydroxyl groups. Cysteine can form disulfide bonds, and proline's ring restricts backbone rotation, breaking helices. Ionizable groups give each amino acid a characteristic pKa and each protein an isoelectric point.",
      "Amino acids join by peptide bonds, formed by dehydration between one carboxyl and the next amino group on the ribosome. Humans cannot synthesize nine essential amino acids, including lysine, leucine, and tryptophan, and must obtain them from the diet. Amino acids also serve other roles: glutamate and glycine are neurotransmitters, tyrosine gives rise to dopamine, and the carbon skeletons can enter the Krebs cycle for energy."
    ],
    points: [
      "Glycine is achiral because its side chain is a single hydrogen atom.",
      "Selenocysteine is a rare 21st genetically encoded amino acid, inserted at certain UGA codons.",
      "Phenylketonuria results from inability to convert phenylalanine to tyrosine because of deficient phenylalanine hydroxylase.",
      "Histidine, with a side-chain pKa near 6, can act as a proton donor or acceptor near neutral pH.",
      "Peptide bonds have partial double-bond character, making the peptide group planar and rigid."
    ],
    miss: "Proteins are built from both D- and L-amino acids in roughly equal amounts.",
    scn: {
      q: "A protein's buried core is rich in leucine and valine. A mutation replaces one core leucine with aspartate. Predict the likely effect on stability, and explain why.",
      a: "Destabilizing: a buried charged group cannot be solvated and disrupts hydrophobic packing.",
      w: [
        "Stabilizing: the negative charge forms strong salt bridges with surrounding hydrophobic residues.",
        "No effect: amino acids of similar size are interchangeable regardless of polarity.",
        "Stabilizing: aspartate forms disulfide bonds that lock the core in place."
      ]
    }
  },
  'glycolysis': {
    more: [
      "Glycolysis is a ten-step cytosolic pathway converting one glucose (6 carbons) into two pyruvate (3 carbons). The first phase invests 2 ATP, at hexokinase and phosphofructokinase-1, producing fructose-1,6-bisphosphate, which aldolase splits into two three-carbon sugars. The payoff phase then generates 4 ATP by substrate-level phosphorylation, at phosphoglycerate kinase and pyruvate kinase, and 2 NADH at glyceraldehyde-3-phosphate dehydrogenase, for a net of 2 ATP and 2 NADH per glucose.",
      "Phosphofructokinase-1 is the main control point. It is inhibited by high ATP and citrate and activated by AMP and fructose-2,6-bisphosphate, so flux rises when cellular energy is low. Under anaerobic conditions, NADH must be reoxidized to keep the pathway running: lactate dehydrogenase converts pyruvate to lactate in muscle and red blood cells, while yeast convert pyruvate to ethanol and CO2.",
      "With oxygen, pyruvate enters mitochondria and is converted by pyruvate dehydrogenase into acetyl-CoA for the Krebs cycle. Red blood cells lack mitochondria and depend entirely on glycolysis. Many tumors show the Warburg effect, favoring glycolysis and lactate production even with oxygen present, a feature exploited in FDG-PET imaging, which detects high glucose uptake. Pyruvate kinase deficiency causes hemolytic anemia because red cells run short of ATP."
    ],
    points: [
      "Glycolysis occurs in the cytosol and needs no oxygen, which makes it likely one of the oldest pathways.",
      "The reaction catalyzed by phosphofructokinase-1 is the committed step of glycolysis.",
      "Fermentation does not generate extra ATP; it regenerates NAD+ so glycolysis can continue.",
      "Hexokinase is inhibited by its product glucose-6-phosphate, while liver glucokinase is not.",
      "Arsenate uncouples glycolytic ATP gain by replacing phosphate at glyceraldehyde-3-phosphate dehydrogenase, bypassing the ATP-forming step."
    ],
    miss: "Glycolysis requires oxygen, so it stops completely in oxygen-starved muscle cells.",
    scn: {
      q: "A muscle cell sprinting with little oxygen has fully inhibited lactate dehydrogenase. What happens to glycolysis and why?",
      a: "It stalls because NADH cannot be reoxidized, so NAD+ runs out at GAPDH.",
      w: [
        "It speeds up because pyruvate accumulates and activates phosphofructokinase-1.",
        "It stalls because the first-phase ATP investment cannot be repaid by the cell.",
        "It continues normally because mitochondria regenerate NAD+ without oxygen."
      ]
    }
  },
  'michaelis-menten kinetics': MM1,
  'allosteric regulation': {
    more: [
      "In allosteric regulation, an effector binds a regulatory site separate from the active site and shifts the protein between conformations of low and high activity, often called the T (tense) and R (relaxed) states. Positive effectors stabilize the R state, while negative effectors stabilize the T state. Allosteric enzymes are often multi-subunit, and their rate curves are sigmoidal rather than hyperbolic, allowing a small change in effector or substrate level to produce a large change in activity.",
      "Aspartate transcarbamoylase, which begins pyrimidine synthesis, is a classic example. It is inhibited by the end product CTP and activated by ATP, so the cell balances purine and pyrimidine pools. Phosphofructokinase-1 is inhibited by ATP and citrate and activated by AMP, linking glycolytic flux to energy state. Such feedback inhibition lets pathways shut down when the product is plentiful, saving resources.",
      "Allostery also extends beyond enzymes: oxygen binding to hemoglobin is modulated by 2,3-bisphosphoglycerate, H+, and CO2, which lower affinity in tissues and promote oxygen release. Drugs can exploit allosteric sites for selectivity; benzodiazepines bind a site on the GABA-A receptor distinct from where GABA binds and enhance chloride channel opening. Because allosteric sites are less conserved than active sites, such drugs can target one family member more specifically."
    ],
    points: [
      "Allosteric effectors need not resemble the substrate, unlike classic competitive inhibitors.",
      "Heterotropic effectors differ from the substrate; homotropic effectors are the substrate itself, as in cooperativity.",
      "The Monod-Wyman-Changeux model describes concerted transitions of all subunits between T and R states.",
      "Allosteric inhibitors can lower Vmax or raise K0.5, depending on whether they affect catalysis or binding.",
      "Covalent modification, such as phosphorylation, is distinct from allostery, which depends on noncovalent effector binding."
    ],
    miss: "Allosteric inhibitors work by competing with the substrate for the active site.",
    scn: {
      q: "In a pathway, the final product inhibits the first enzyme at a site unlike the substrate site. Raising substrate concentration only partly relieves inhibition. What does this reveal about the mechanism?",
      a: "The inhibitor binds elsewhere and shifts conformation, so substrate cannot fully outcompete it.",
      w: [
        "The inhibitor binds the active site irreversibly and permanently destroys the enzyme.",
        "The inhibitor competes directly with substrate, so more substrate always fully restores activity.",
        "The inhibitor lowers the enzyme concentration by accelerating gene transcription."
      ]
    }
  },
  'krebs cycle': {
    more: [
      "The Krebs cycle, also called the citric acid or TCA cycle, runs in the mitochondrial matrix of eukaryotes. Acetyl-CoA (2 carbons) condenses with oxaloacetate (4 carbons) via citrate synthase to give citrate (6 carbons). Two decarboxylations, at isocitrate dehydrogenase and alpha-ketoglutarate dehydrogenase, release 2 CO2, and the cycle regenerates oxaloacetate. Each turn produces 3 NADH, 1 FADH2, and 1 GTP or ATP.",
      "The carbon atoms released as CO2 come from oxaloacetate, not directly from the acetyl group of that turn. The energy is held mainly in the reduced carriers, which feed electrons to the electron transport chain; per glucose, two turns give 6 NADH and 2 FADH2. Succinate dehydrogenase is unique because it is also Complex II of the electron transport chain and is embedded in the inner membrane.",
      "Regulation matches the cycle to energy demand: high NADH and ATP inhibit isocitrate dehydrogenase and alpha-ketoglutarate dehydrogenase, while ADP and Ca2+ activate them. The cycle also supplies biosynthetic precursors, such as citrate for fatty acids and alpha-ketoglutarate for glutamate. Thiamine deficiency impairs alpha-ketoglutarate dehydrogenase and pyruvate dehydrogenase, contributing to beriberi and Wernicke encephalopathy. Arsenic poisoning also inhibits lipoamide-dependent enzymes."
    ],
    points: [
      "Oxygen is not used directly in the cycle, but the cycle halts without it because NAD+ is not regenerated.",
      "Fats, through acetyl-CoA, and many amino acids can all feed carbon into the cycle.",
      "Anaplerotic reactions, such as pyruvate carboxylase, replenish intermediates drawn off for biosynthesis.",
      "Fumarase hydrates fumarate to malate, and malate dehydrogenase regenerates oxaloacetate.",
      "Fluoroacetate poisons the cycle after being converted to fluorocitrate, which blocks aconitase."
    ],
    miss: "The Krebs cycle produces most of the cell's ATP directly through substrate-level phosphorylation.",
    scn: {
      q: "A cell is fully deprived of oxygen but has abundant acetyl-CoA. Predict what happens to the Krebs cycle and why.",
      a: "It slows sharply because NADH and FADH2 accumulate, leaving too little NAD+ and FAD.",
      w: [
        "It speeds up because accumulated NADH activates isocitrate dehydrogenase directly.",
        "It continues unchanged because oxygen is consumed only in glycolysis.",
        "It reverses direction to consume CO2 and regenerate acetyl-CoA."
      ]
    }
  },
  'proton-motive force': {
    more: [
      "Proton-motive force is the stored energy of a transmembrane proton gradient, proposed by Peter Mitchell in his chemiosmotic theory. It has two components: a chemical term from the pH difference, and an electrical term from the membrane potential. In mitochondria the intermembrane space is more acidic by about 0.5 to 1 pH unit, and the matrix is about 150 to 180 mV negative, giving a total near 200 mV.",
      "The electron transport chain builds this force by pumping protons out of the matrix at Complexes I, III, and IV. Protons flow back through ATP synthase (Complex V): rotation of its membrane-embedded c-ring drives conformational changes in the F1 head, whose three catalytic sites cycle through binding, ADP phosphorylation, and release in the binding-change mechanism. Roughly 10 protons are needed per full turn, producing 3 ATP.",
      "The same principle operates in bacteria, which use the plasma membrane, and in chloroplasts, where the thylakoid lumen is acidified. The force also powers other work, including flagellar rotation and transport of pyruvate and phosphate. Uncouplers such as 2,4-dinitrophenol carry protons across the membrane and dissipate the gradient, releasing energy as heat. Brown fat uses uncoupling protein 1 to do this deliberately for thermogenesis."
    ],
    points: [
      "Both the pH gradient and membrane potential contribute to the total force that drives ATP synthesis.",
      "Oligomycin blocks ATP synthase's proton channel, which halts respiration because the gradient builds up and electron flow stops.",
      "Proton pumping at Complex II does not occur; it only passes electrons from FADH2 to ubiquinone.",
      "Intact, impermeable inner mitochondrial membranes are required; leaks reduce coupling efficiency.",
      "Bacteria such as E. coli generate the force across their plasma membrane, which faces the cytoplasm."
    ],
    miss: "ATP synthase is powered by electrons flowing directly through it from NADH to oxygen.",
    scn: {
      q: "Adding an uncoupler to respiring mitochondria collapses the proton gradient. What happens to oxygen consumption and ATP synthesis, and why?",
      a: "Oxygen use rises because electron flow is no longer restrained, but ATP synthesis falls.",
      w: [
        "Oxygen use falls and ATP synthesis rises because protons flow freely into the matrix.",
        "Both oxygen use and ATP synthesis fall because electron transfer depends on ATP synthase.",
        "Both rise because uncouplers supply extra protons to Complex V."
      ]
    }
  },
  'protein folding funnel': {
    more: [
      "Levinthal's paradox points out that a 100-residue protein could sample astronomically many conformations, so random search would take longer than the age of the universe, yet proteins fold in milliseconds to seconds. The folding funnel resolves this: the energy landscape is shaped like a funnel, with a wide rim of many high-energy unfolded conformations narrowing toward a single low-energy native state. Folding is therefore guided, not random.",
      "On this landscape, the vertical axis is free energy and the width reflects conformational entropy. Chains descend by forming local contacts, often secondary structure and a hydrophobic collapse, while many routes lead to the same bottom. Landscapes may have local minima, which are kinetic traps with partially misfolded states. Cells counter these with chaperones such as Hsp70 and the GroEL/GroES chamber, which help proteins escape traps or avoid aggregation.",
      "Anfinsen's ribonuclease experiments showed that sequence alone determines the native structure: urea and mercaptoethanol unfolded the protein, and removal allowed refolding to active enzyme. Misfolding has clinical consequences. In prion diseases, PrP changes to a beta-sheet-rich form that templates others, and in Alzheimer's disease amyloid-beta forms fibrils. These aggregated states occupy deep minima on the landscape that can be even more stable than the native fold."
    ],
    points: [
      "Hydrophobic collapse, which releases ordered water and increases solvent entropy, is a major driving force of folding.",
      "Anfinsen's principle states that the amino acid sequence contains the information needed for the native fold.",
      "Proline cis-trans isomerization is slow and can be rate-limiting; peptidyl-prolyl isomerases speed it.",
      "Chaperones generally do not impart the folded structure; they prevent misfolding and aggregation.",
      "Native proteins are only marginally stable, typically by about 20 to 60 kJ/mol."
    ],
    miss: "Proteins fold by randomly trying every possible conformation until they find the lowest-energy one.",
    scn: {
      q: "A mutation creates a deep local minimum on a protein's folding landscape, separate from the native state. Predict the consequence in cells and one cellular response.",
      a: "Chains get trapped misfolded and may aggregate; chaperones or proteasomal degradation respond.",
      w: [
        "The protein folds faster because deeper minima always speed folding to the native state.",
        "The protein remains soluble because misfolded states cannot form intermolecular contacts.",
        "Ribosomes pause translation permanently until the chain reaches the native minimum."
      ]
    }
  },
  'cooperativity': {
    more: [
      "Cooperativity arises in proteins with several binding sites, where binding of a ligand to one site changes the affinity of the others. Positive cooperativity increases affinity, producing a sigmoidal binding curve instead of a hyperbola. Hemoglobin is the standard example: its four subunits bind oxygen with a Hill coefficient near 2.8, whereas monomeric myoglobin binds with a coefficient of 1 and a hyperbolic curve and higher affinity.",
      "The mechanism involves a conformational shift. In deoxyhemoglobin, the T state has low affinity, with salt bridges between subunits. When oxygen binds a heme, the iron moves into the porphyrin plane and pulls on the proximal histidine, which shifts helix F and triggers a rotation of the alpha-beta dimers, breaking salt bridges. This favors the high-affinity R state, so each further O2 binds more easily. The MWC and KNF models describe this concerted or sequential behavior.",
      "Cooperativity lets hemoglobin load nearly fully in the lungs, at about 100 mmHg O2, and unload substantially in tissues, at about 20 to 40 mmHg, over a narrow pressure range. Effectors tune this: 2,3-BPG, H+, and CO2 stabilize the T state and shift the curve right (the Bohr effect). In sickle cell disease, a Glu6Val mutation promotes polymerization of deoxy-hemoglobin S, which is worse at low oxygen."
    ],
    points: [
      "The Hill coefficient measures cooperativity: above 1 is positive, 1 is none, below 1 is negative.",
      "The Hill coefficient is usually less than the number of binding sites, even for highly cooperative proteins.",
      "Fetal hemoglobin binds 2,3-BPG poorly, giving higher oxygen affinity than adult hemoglobin.",
      "Myoglobin is a single-chain protein and therefore cannot show cooperativity.",
      "Carbon monoxide binds hemoglobin more than 200 times tighter than O2 and also shifts the curve left."
    ],
    miss: "Cooperativity means hemoglobin binds oxygen more tightly than myoglobin does at every oxygen pressure.",
    scn: {
      q: "A hemoglobin mutant is locked in the T state and cannot switch to the R state. Predict its oxygen binding curve and effect on delivery.",
      a: "Low affinity and loss of sigmoidal shape, with poor oxygen loading in the lungs.",
      w: [
        "Very high affinity with a steeper sigmoidal curve, giving excellent unloading in tissues.",
        "A hyperbolic curve with high affinity, giving enhanced oxygen unloading in tissues.",
        "No change, since cooperativity depends only on the number of heme groups."
      ]
    }
  },
  'michaelis–menten kinetics': {
    more: [
      "This model describes how the initial rate of an enzyme-catalyzed reaction depends on substrate concentration. The enzyme and substrate form a complex ES, which converts to product at rate constant kcat. Under steady-state assumptions, v0 = Vmax[S]/(Km + [S]). The model applies to simple enzymes with one substrate, measured early, when product is negligible and substrate has barely been consumed.",
      "Km is defined as (k-1 + kcat)/k1 and equals the substrate level giving half-maximal rate. A small Km suggests tight binding, while a large Km suggests that more substrate is needed to saturate. Carbonic anhydrase has a kcat near 10^6 per second, among the fastest known, whereas lysozyme turns over about once every few seconds. The ratio kcat/Km provides the best comparison between enzymes or between alternative substrates.",
      "Experimentally, one measures initial velocities across a range of substrate concentrations and fits the hyperbola. Lineweaver-Burk double-reciprocal plots give a straight line with y-intercept 1/Vmax and x-intercept -1/Km, which is useful for identifying inhibition types. Competitive inhibitors change the slope and x-intercept only; noncompetitive inhibitors change the y-intercept. Allosteric enzymes violate the model, giving sigmoidal curves described by the Hill equation."
    ],
    points: [
      "Vmax depends on total enzyme concentration, while Km does not.",
      "In a Lineweaver-Burk plot, the x-intercept is -1/Km and the y-intercept is 1/Vmax.",
      "Km approximates the dissociation constant Kd only when kcat is much smaller than k-1.",
      "Competitive inhibition increases apparent Km and leaves Vmax unchanged.",
      "Measuring initial velocity avoids complications from product inhibition and the reverse reaction."
    ],
    miss: "Doubling the enzyme concentration halves Km because the enzyme saturates at lower substrate levels.",
    scn: {
      q: "Two enzymes catalyze the same reaction. Enzyme A has Km 0.1 mM and Vmax 10; enzyme B has Km 5 mM and Vmax 10 at equal enzyme amounts. At 0.1 mM substrate, which is faster and why?",
      a: "Enzyme A, at half of Vmax, while B is only near 2 percent of Vmax.",
      w: [
        "Enzyme B, because its higher Km indicates tighter substrate binding.",
        "They are equal, because both enzymes share the same Vmax.",
        "Enzyme B, because a higher Km means higher catalytic efficiency at low substrate."
      ]
    }
  },
  'electron transport chain': {
    more: [
      "The electron transport chain consists of four protein complexes in the inner mitochondrial membrane, plus two mobile carriers, ubiquinone (coenzyme Q) and cytochrome c. NADH donates electrons at Complex I and FADH2 at Complex II. Electrons pass to ubiquinone, then Complex III, cytochrome c, and Complex IV, which transfers them to O2 to make water. Each step moves electrons to a carrier with a higher reduction potential.",
      "The energy released pumps protons from the matrix into the intermembrane space: about 4 H+ at Complex I, 4 at Complex III through the Q cycle, and 2 at Complex IV, roughly 10 per NADH. This creates the proton-motive force that ATP synthase uses. Oxygen is the terminal acceptor, and without it the chain backs up, so NADH accumulates and the Krebs cycle stalls. About 2.5 ATP are made per NADH and 1.5 per FADH2.",
      "Specific poisons block specific points: rotenone inhibits Complex I, antimycin A Complex III, and cyanide, azide, and carbon monoxide Complex IV, rapidly shutting down aerobic ATP production. Partial reduction of oxygen can leak superoxide radicals, a source of oxidative damage that cells counter with superoxide dismutase. Mutations in mitochondrial DNA encoding chain subunits cause diseases such as Leber hereditary optic neuropathy."
    ],
    points: [
      "Complex II, succinate dehydrogenase, does not pump protons, so FADH2 yields less ATP than NADH.",
      "Cytochrome c is a small soluble protein in the intermembrane space; ubiquinone is a lipid-soluble carrier.",
      "Complex IV reduces O2 with four electrons to give two H2O, avoiding release of reactive intermediates.",
      "Most subunits are encoded in nuclear DNA, though 13 core proteins come from mitochondrial DNA.",
      "In bacteria the chain operates in the plasma membrane, with electrons sometimes passed to acceptors other than oxygen."
    ],
    miss: "The electron transport chain itself makes ATP directly at each complex it passes electrons through.",
    scn: {
      q: "Rotenone blocks Complex I. If succinate is supplied to the mitochondria, can the chain still make some ATP, and how?",
      a: "Yes; succinate feeds Complex II, bypassing Complex I, so fewer protons are pumped.",
      w: [
        "No; all electrons must enter through Complex I, so respiration stops entirely.",
        "Yes; succinate donates electrons directly to oxygen without any proton pumping.",
        "No; Complex II requires NADH from Complex I as its electron source."
      ]
    }
  },
  'post-translational modification': {
    more: [
      "Post-translational modifications (PTMs) are covalent changes to a protein after its synthesis on the ribosome, greatly expanding the roughly 20,000 human protein-coding genes into many more functional forms. They include phosphorylation, glycosylation, ubiquitination, acetylation, methylation, lipidation, and proteolytic cleavage. Each adds or removes a chemical group, or cuts the chain, altering activity, location, stability, or interactions.",
      "Phosphorylation is the best known: kinases add phosphate from ATP to serine, threonine, or tyrosine, and phosphatases remove it. This reversible switch drives signaling cascades such as MAP kinase pathways. Glycogen phosphorylase is activated by phosphorylation, while ubiquitin chains on lysine residues mark proteins for proteasomal destruction. Acetylation of histone lysines neutralizes their positive charge, loosening chromatin and promoting transcription.",
      "Other PTMs are irreversible or structural. Insulin is made as preproinsulin, and cleavage and disulfide formation produce the mature hormone. Collagen requires hydroxylation of proline residues by an enzyme needing vitamin C; deficiency causes scurvy because collagen fibers are weak. Gamma-carboxylation of glutamate in clotting factors requires vitamin K, and warfarin blocks the vitamin's recycling, reducing clotting. N-linked glycosylation begins in the endoplasmic reticulum and aids folding and sorting."
    ],
    points: [
      "Phosphorylation adds a negatively charged group, which can change a protein's shape and binding partners.",
      "Ubiquitination can signal degradation, but monoubiquitination and other chain types have non-degradative roles.",
      "Proteolytic activation of zymogens, such as trypsinogen to trypsin, is an irreversible PTM.",
      "Lipid attachment, like farnesylation of Ras, anchors proteins to membranes.",
      "Disulfide bond formation in the endoplasmic reticulum stabilizes secreted proteins, whose environment is oxidizing."
    ],
    miss: "All post-translational modifications are rapidly reversible switches that cells can turn on and off.",
    scn: {
      q: "A kinase inhibitor is added to cells, and a target enzyme normally activated by phosphorylation is monitored. Predict its activity and what restores it if a phosphatase is also active.",
      a: "Activity falls as phosphatases strip phosphate; restoring kinase activity re-establishes the active form.",
      w: [
        "Activity rises because phosphatases are unopposed and add phosphate groups to the enzyme.",
        "Activity is unchanged because phosphorylation alters the amino acid sequence permanently.",
        "Activity falls permanently because dephosphorylation cannot be reversed by any kinase."
      ]
    }
  }
})
