// Seeds demo data: 1 admin, 6 students, 36 books, requests, wishlist items and alerts.
// Usage: npm run seed   (reads MONGO_URI from .env)
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Book = require('../models/Book');
const Request = require('../models/Request');
const Wishlist = require('../models/Wishlist');
const Alert = require('../models/Alert');


const students = [
  { name: 'Aarav Sharma', email: 'aarav@bookswap.com', branch: 'CSE', semester: 3, college: 'K.R. Mangalam University' },
  { name: 'Diya Verma', email: 'diya@bookswap.com', branch: 'CSE', semester: 5, college: 'K.R. Mangalam University' },
  { name: 'Rohan Mehta', email: 'rohan@bookswap.com', branch: 'ECE', semester: 4, college: 'K.R. Mangalam University' },
  { name: 'Priya Singh', email: 'priya@bookswap.com', branch: 'ME', semester: 2, college: 'K.R. Mangalam University' },
  { name: 'Kabir Khan', email: 'kabir@bookswap.com', branch: 'IT', semester: 6, college: 'K.R. Mangalam University' },
  { name: 'Ananya Gupta', email: 'ananya@bookswap.com', branch: 'CE', semester: 1, college: 'K.R. Mangalam University' },
];

// [title, author, branch, semester, condition, type, price|exchangeFor, owner index, description]
const catalogue = [
  ['Data Structures Using C', 'Reema Thareja', 'CSE', 3, 'Good', 'sell', 280, 1, 'Clean copy, a few highlighted chapters on trees and graphs.'],
  ['Introduction to Algorithms', 'Thomas H. Cormen', 'CSE', 4, 'Fair', 'sell', 650, 1, 'The classic CLRS. Spine slightly worn, all pages intact.'],
  ['Operating System Concepts', 'Abraham Silberschatz', 'CSE', 5, 'Good', 'sell', 420, 0, 'Dinosaur book, 9th edition. Light pencil notes.'],
  ['Database System Concepts', 'Henry F. Korth', 'CSE', 5, 'New', 'sell', 540, 2, 'Bought but barely used. Includes SQL practice sheets.'],
  ['Computer Networks', 'Andrew S. Tanenbaum', 'CSE', 6, 'Good', 'sell', 380, 4, 'Fifth edition, very readable condition.'],
  ['Discrete Mathematics and Its Applications', 'Kenneth H. Rosen', 'CSE', 3, 'Fair', 'exchange', 'Digital Logic Design by Morris Mano', 0, 'Happy to swap for a logic design book.'],
  ['Let Us C', 'Yashavant Kanetkar', 'CSE', 1, 'Good', 'sell', 150, 5, 'First-year programming staple with solved examples.'],
  ['Theory of Computation', 'Michael Sipser', 'CSE', 6, 'Good', 'sell', 360, 1, 'Great for automata. Few margin notes.'],
  ['Software Engineering', 'Roger S. Pressman', 'IT', 5, 'Good', 'sell', 330, 4, 'Seventh edition, clean pages.'],
  ['Web Technologies', 'Uttam K. Roy', 'IT', 4, 'Fair', 'sell', 190, 4, 'Covers HTML, CSS, JS and PHP basics.'],
  ['Java: The Complete Reference', 'Herbert Schildt', 'IT', 3, 'Good', 'sell', 410, 0, 'Latest edition, no torn pages.'],
  ['Data Communication and Networking', 'Behrouz A. Forouzan', 'IT', 4, 'Good', 'sell', 300, 1, 'Highlighted OSI and TCP/IP chapters.'],
  ['Digital Signal Processing', 'John G. Proakis', 'ECE', 5, 'Good', 'sell', 450, 2, 'Solid DSP reference with solved problems.'],
  ['Electronic Devices and Circuit Theory', 'Robert L. Boylestad', 'ECE', 3, 'Fair', 'sell', 260, 2, 'Used for two semesters, cover slightly faded.'],
  ['Microprocessors and Interfacing', 'Douglas V. Hall', 'ECE', 4, 'Good', 'exchange', 'Signals and Systems by Oppenheim', 2, 'Looking for a signals book in return.'],
  ['Communication Systems', 'Simon Haykin', 'ECE', 6, 'New', 'sell', 520, 3, 'Unused, still has the shop wrapper.'],
  ['Digital Logic Design', 'M. Morris Mano', 'ECE', 3, 'Good', 'sell', 220, 0, 'Includes K-map practice pages.'],
  ['Engineering Mechanics', 'S. Timoshenko', 'ME', 1, 'Fair', 'sell', 180, 3, 'First-year mechanics, readable and complete.'],
  ['Thermodynamics: An Engineering Approach', 'Yunus A. Cengel', 'ME', 3, 'Good', 'sell', 480, 3, 'Seventh edition with property tables.'],
  ['Fluid Mechanics', 'Frank M. White', 'ME', 4, 'Good', 'sell', 390, 5, 'Neat copy, solved examples marked.'],
  ['Strength of Materials', 'R.K. Bansal', 'ME', 3, 'Poor', 'sell', 90, 3, 'Heavily used but every page is there. Budget pick.'],
  ['Theory of Machines', 'S.S. Rattan', 'ME', 5, 'Good', 'exchange', 'Machine Design by V.B. Bhandari', 3, 'Swap for a machine design book.'],
  ['Basic Civil Engineering', 'S.S. Bhavikatti', 'CE', 1, 'Good', 'sell', 170, 5, 'Perfect for first-year civil.'],
  ['Structural Analysis', 'R.C. Hibbeler', 'CE', 5, 'Good', 'sell', 430, 5, 'Hibbeler, tenth edition, clean.'],
  ['Soil Mechanics and Foundations', 'B.C. Punmia', 'CE', 4, 'Fair', 'sell', 240, 5, 'Used by two seniors, still solid.'],
  ['Surveying', 'B.C. Punmia', 'CE', 3, 'New', 'sell', 310, 0, 'Brand new, bought a duplicate by mistake.'],
  ['Concrete Technology', 'M.S. Shetty', 'CE', 6, 'Good', 'sell', 270, 5, 'Includes mix design tables.'],
  ['Electrical Machines', 'P.S. Bimbhra', 'EE', 4, 'Good', 'sell', 350, 2, 'Covers DC machines and transformers.'],
  ['Power Systems Analysis', 'Hadi Saadat', 'EE', 6, 'Good', 'sell', 400, 2, 'Lots of worked load-flow examples.'],
  ['Network Analysis and Synthesis', 'Franklin F. Kuo', 'EE', 3, 'Fair', 'sell', 200, 4, 'Some highlighting in the first chapters.'],
  ['Control Systems Engineering', 'Norman S. Nise', 'EE', 5, 'New', 'sell', 500, 1, 'Unopened gift copy.'],
  ['Engineering Mathematics', 'B.S. Grewal', 'CSE', 2, 'Good', 'sell', 240, 3, 'Higher Engineering Mathematics, ideal for semester 2.'],
  ['Engineering Physics', 'H.K. Malik', 'ECE', 1, 'Good', 'sell', 160, 2, 'Clean notes-free copy.'],
  ['Engineering Chemistry', 'Jain and Jain', 'ME', 2, 'Fair', 'exchange', 'Engineering Graphics by N.D. Bhatt', 3, 'Swap for engineering graphics.'],
  ['Computer Organization and Architecture', 'William Stallings', 'IT', 4, 'Good', 'sell', 370, 4, 'Stallings 10th edition.'],
  ['Artificial Intelligence: A Modern Approach', 'Stuart Russell', 'CSE', 7, 'Good', 'sell', 720, 1, 'The AIMA bible, hardly any markings.'],
  ['Compiler Design', 'Alfred V. Aho', 'CSE', 7, 'Good', 'sell', 410, 0, 'The Dragon book, second edition.'],
];

const run = async () => {
  await Promise.all([User.deleteMany({}), Book.deleteMany({}), Request.deleteMany({}), Wishlist.deleteMany({}), Alert.deleteMany({})]);
  await Promise.all([User.init(), Book.init(), Request.init(), Wishlist.init(), Alert.init()]); // make sure indexes exist

  const admin = await User.create({ name: 'BookSwap Admin', email: 'admin@bookswap.com', password: 'Admin@123', role: 'admin' });
  const users = [];
  for (const s of students) users.push(await User.create({ ...s, password: 'Student@123' }));

  const books = [];
  for (const [i, c] of catalogue.entries()) {
    const [title, author, branch, semester, condition, listingType, extra, ownerIdx, description] = c;
    const doc = {
      title, author, branch, semester, condition, listingType, description,
      owner: users[ownerIdx]._id,
    };
    if (listingType === 'sell') doc.price = extra; else doc.exchangeFor = extra;
    // spread creation dates over the last 3 weeks so the feed looks natural
    doc.createdAt = new Date(Date.now() - (catalogue.length - i) * 14 * 3600 * 1000);
    books.push(await Book.create(doc));
  }
  // a couple of books already sold, one reserved
  await Book.updateOne({ _id: books[6]._id }, { status: 'sold' });
  await Book.updateOne({ _id: books[17]._id }, { status: 'sold' });
  await Book.updateOne({ _id: books[11]._id }, { status: 'reserved' });

  const mk = (book, requester, status, message) =>
    Request.create({ book: book._id, requester: users[requester]._id, owner: book.owner, status, message });
  await mk(books[0], 0, 'pending', 'Hi! Is this still available? I can pick it up on campus tomorrow.');
  await mk(books[0], 4, 'pending', 'Interested! Can you do a little lower on the price?');
  await mk(books[3], 1, 'pending', 'I need this for next semester. Please let me know.');
  await mk(books[12], 4, 'rejected', 'Is the DSP book still with you?');
  await mk(books[11], 3, 'accepted', 'I will take it, thanks!');
  await mk(books[6], 2, 'accepted', 'Needed for my brother, thanks!');
  await mk(books[17], 5, 'accepted', 'Great, I will collect it after class.');
  await mk(books[1], 2, 'cancelled', 'Found a cheaper copy, cancelling. Thanks!');
  await mk(books[18], 0, 'pending', 'Would love this for thermodynamics, still available?');

  const wl = (u, wantedTitle, branch, semester) => Wishlist.create({ user: users[u]._id, wantedTitle, branch, semester });
  await wl(0, 'operating system', 'CSE', 5);
  await wl(0, 'algorithms', 'CSE', undefined);
  await wl(1, 'compiler', 'CSE', 7);
  await wl(2, 'signals', 'ECE', undefined);
  await wl(3, 'thermodynamics', 'ME', 3);
  await wl(4, 'java', undefined, undefined);
  await wl(5, 'surveying', 'CE', undefined);

  const al = (u, book, type, message, isRead = false) => Alert.create({ user: users[u]._id, book: book._id, type, message, isRead });
  await al(0, books[2], 'wishlist_match', `"${books[2].title}" matching your wishlist "operating system" was just listed (CSE, Sem 5)`);
  await al(0, books[1], 'wishlist_match', `"${books[1].title}" matching your wishlist "algorithms" was just listed (CSE, Sem 4)`, true);
  await al(1, books[35], 'wishlist_match', `"${books[35].title}" matching your wishlist "compiler" was just listed (CSE, Sem 7)`);
  await al(1, books[0], 'request_received', 'Aarav Sharma requested your book "Data Structures Using C"');
  await al(4, books[10], 'wishlist_match', `"${books[10].title}" matching your wishlist "java" was just listed (IT, Sem 3)`);
  await al(3, books[11], 'request_accepted', `Your request for "${books[11].title}" was accepted!`);

  console.log(`Seeded: ${await User.countDocuments()} users, ${await Book.countDocuments()} books, ${await Request.countDocuments()} requests, ${await Wishlist.countDocuments()} wishlist items, ${await Alert.countDocuments()} alerts`);
  console.log('Admin:   admin@bookswap.com / Admin@123');
  console.log('Student: aarav@bookswap.com / Student@123 (and diya, rohan, priya, kabir, ananya @bookswap.com)');
  return { admin, users, books };
};

module.exports = run;

if (require.main === module) {
  connectDB().then(run).then(() => mongoose.disconnect()).catch((e) => { console.error(e); process.exit(1); });
}
