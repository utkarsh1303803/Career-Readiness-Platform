-- Keep existing active assessments and attempt history intact.
WITH banks(skill, questions) AS (VALUES
('TypeScript', $quiz$[
  {"text":"Which type requires narrowing before arbitrary property access?","options":["unknown","Partial","Pick","satisfies","keyof"],"correctIndex":0,"marks":1,"level":1},
  {"text":"Which operator verifies compatibility while preserving inferred types?","options":["unknown","satisfies","Partial","Pick","keyof"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which operator produces a union of property names?","options":["keyof","satisfies","unknown","Pick","Partial"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which utility makes all properties optional?","options":["unknown","Partial","keyof","Pick","satisfies"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which utility selects a subset of keys?","options":["satisfies","unknown","Pick","keyof","Partial"],"correctIndex":2,"marks":1,"level":5}
]$quiz$::jsonb),
('C', $quiz$[
  {"text":"Which function allocates uninitialized heap storage?","options":["sizeof","realloc","malloc","calloc","free"],"correctIndex":2,"marks":1,"level":1},
  {"text":"Which function releases a dynamically allocated block?","options":["sizeof","free","calloc","malloc","realloc"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which function allocates an array and zeroes its bytes?","options":["calloc","realloc","free","sizeof","malloc"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which operator returns an object's size in bytes?","options":["sizeof","malloc","calloc","free","realloc"],"correctIndex":0,"marks":1,"level":4},
  {"text":"Which function changes the size of an allocation?","options":["free","calloc","sizeof","realloc","malloc"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('C++', $quiz$[
  {"text":"Which smart pointer represents exclusive ownership?","options":["shared_ptr","unique_ptr","vector","weak_ptr","map"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which smart pointer shares ownership through a reference count?","options":["map","weak_ptr","shared_ptr","vector","unique_ptr"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which pointer observes shared ownership without extending lifetime?","options":["shared_ptr","unique_ptr","weak_ptr","vector","map"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which container stores a growable contiguous sequence of ints?","options":["unique_ptr","vector","map","shared_ptr","weak_ptr"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which associative container maintains unique keys in sorted order?","options":["unique_ptr","weak_ptr","map","shared_ptr","vector"],"correctIndex":2,"marks":1,"level":5}
]$quiz$::jsonb),
('C#', $quiz$[
  {"text":"Which keyword suspends an async method until a task completes?","options":["override","sealed","using","await","virtual"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which keyword ensures a disposable resource is released at scope exit?","options":["sealed","virtual","using","override","await"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which keyword declares a method that derived classes may redefine?","options":["using","await","sealed","virtual","override"],"correctIndex":3,"marks":1,"level":3},
  {"text":"Which keyword supplies a replacement for an inherited virtual method?","options":["override","await","using","virtual","sealed"],"correctIndex":0,"marks":1,"level":4},
  {"text":"Which keyword prevents further inheritance of a class?","options":["await","sealed","override","using","virtual"],"correctIndex":1,"marks":1,"level":5}
]$quiz$::jsonb),
('Go', $quiz$[
  {"text":"Which keyword launches a goroutine?","options":["defer","go","select","make","close"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which keyword schedules a call for function exit?","options":["go","select","close","make","defer"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which statement chooses among channel operations?","options":["close","select","make","defer","go"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which built-in signals that no more values will be sent on a channel?","options":["defer","close","make","go","select"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which built-in initializes a channel?","options":["close","defer","select","go","make"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Kotlin', $quiz$[
  {"text":"Which keyword declares a read-only local binding?","options":["?.","?:","var","!!","val"],"correctIndex":4,"marks":1,"level":1},
  {"text":"Which keyword permits reassignment of a binding?","options":["var","val","!!","?.","?:"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which operator skips a member call on a null receiver?","options":["var","val","?:","?.","!!"],"correctIndex":3,"marks":1,"level":3},
  {"text":"Which operator returns a fallback for null?","options":["val","?.","var","!!","?:"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which operator forces a non-null assertion?","options":["val","var","?:","!!","?."],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Rust', $quiz$[
  {"text":"Which type holds either Some or None?","options":["Option","Arc","Result","Vec","Box"],"correctIndex":0,"marks":1,"level":1},
  {"text":"Which type models success or failure with Ok and Err?","options":["Result","Box","Option","Arc","Vec"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which collection is a growable contiguous array?","options":["Arc","Vec","Box","Option","Result"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which smart pointer owns a heap allocation exclusively?","options":["Box","Option","Result","Vec","Arc"],"correctIndex":0,"marks":1,"level":4},
  {"text":"Which pointer supports atomic reference counting across threads?","options":["Option","Result","Box","Vec","Arc"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('OOP', $quiz$[
  {"text":"Which principle hides internal state behind controlled methods?","options":["Overloading","Polymorphism","Composition","Encapsulation","Inheritance"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which relationship lets a subclass extend a base class?","options":["Overloading","Inheritance","Encapsulation","Polymorphism","Composition"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which concept lets one interface dispatch to different implementations?","options":["Encapsulation","Overloading","Inheritance","Polymorphism","Composition"],"correctIndex":3,"marks":1,"level":3},
  {"text":"Which approach builds a class from objects it owns?","options":["Encapsulation","Composition","Overloading","Inheritance","Polymorphism"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which technique defines multiple methods with the same name but different parameter lists in Java?","options":["Encapsulation","Inheritance","Polymorphism","Composition","Overloading"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Data structures', $quiz$[
  {"text":"Which structure best models undo in reverse insertion order?","options":["Trie","Hash table","Stack","FIFO queue","Min-heap"],"correctIndex":2,"marks":1,"level":1},
  {"text":"Which structure serves requests in arrival order?","options":["Hash table","Stack","Min-heap","Trie","FIFO queue"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which structure supports average constant-time lookup by key?","options":["Hash table","Stack","FIFO queue","Trie","Min-heap"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which structure lets a scheduler inspect the lowest priority number at its root?","options":["Min-heap","Hash table","Stack","Trie","FIFO queue"],"correctIndex":0,"marks":1,"level":4},
  {"text":"Which structure supports character-by-character prefix lookup?","options":["Min-heap","Stack","FIFO queue","Trie","Hash table"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Algorithms', $quiz$[
  {"text":"Which search repeatedly halves a sorted array?","options":["Merge sort","Binary search","Kruskal's algorithm","Breadth-first search","Dijkstra's algorithm"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which traversal finds shortest paths in an unweighted graph by visiting layers?","options":["Merge sort","Breadth-first search","Binary search","Dijkstra's algorithm","Kruskal's algorithm"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which shortest-path algorithm repeatedly finalizes the closest unsettled vertex with nonnegative edge weights?","options":["Breadth-first search","Binary search","Dijkstra's algorithm","Merge sort","Kruskal's algorithm"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which sort recursively divides a sequence and combines sorted halves?","options":["Binary search","Breadth-first search","Kruskal's algorithm","Dijkstra's algorithm","Merge sort"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which algorithm selects edges in increasing weight order while avoiding cycles to build a minimum spanning tree?","options":["Dijkstra's algorithm","Kruskal's algorithm","Binary search","Merge sort","Breadth-first search"],"correctIndex":1,"marks":1,"level":5}
]$quiz$::jsonb),
('CSS', $quiz$[
  {"text":"Which property controls the inner space between content and border?","options":["margin","padding","z-index","gap","display"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which property controls outer spacing beyond a border?","options":["gap","padding","margin","display","z-index"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which property sets the gutters between grid tracks?","options":["margin","display","gap","z-index","padding"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which property chooses between grid and flex layout?","options":["gap","display","z-index","margin","padding"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which property orders overlapping positioned siblings within one stacking context?","options":["display","padding","margin","z-index","gap"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Angular', $quiz$[
  {"text":"Which decorator defines a view with a template?","options":["@Injectable","@Output","@Input","@Pipe","@Component"],"correctIndex":4,"marks":1,"level":1},
  {"text":"Which decorator makes a class available for dependency injection metadata?","options":["@Pipe","@Input","@Component","@Injectable","@Output"],"correctIndex":3,"marks":1,"level":2},
  {"text":"Which decorator marks a property for parent-to-child binding?","options":["@Component","@Injectable","@Input","@Output","@Pipe"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which decorator exposes an event to a parent?","options":["@Injectable","@Component","@Pipe","@Output","@Input"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which decorator defines a reusable template value transformation?","options":["@Pipe","@Component","@Injectable","@Input","@Output"],"correctIndex":0,"marks":1,"level":5}
]$quiz$::jsonb),
('Vue', $quiz$[
  {"text":"Which API returns a reactive wrapper accessed with .value for a number?","options":["onMounted","computed","watch","v-model","ref"],"correctIndex":4,"marks":1,"level":1},
  {"text":"Which API creates a cached derived value from a getter?","options":["v-model","ref","onMounted","watch","computed"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which API runs a callback when a specified reactive source changes?","options":["computed","ref","watch","v-model","onMounted"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which hook runs after the component enters the DOM?","options":["ref","v-model","computed","watch","onMounted"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which directive binds a form input in both directions?","options":["computed","v-model","ref","watch","onMounted"],"correctIndex":1,"marks":1,"level":5}
]$quiz$::jsonb),
('Accessibility', $quiz$[
  {"text":"Which attribute references an existing element for its accessible name?","options":["aria-current","aria-describedby","aria-labelledby","aria-live","aria-expanded"],"correctIndex":2,"marks":1,"level":1},
  {"text":"Which attribute references additional help text?","options":["aria-live","aria-labelledby","aria-expanded","aria-describedby","aria-current"],"correctIndex":3,"marks":1,"level":2},
  {"text":"Which attribute communicates whether a disclosure is open?","options":["aria-labelledby","aria-live","aria-current","aria-describedby","aria-expanded"],"correctIndex":4,"marks":1,"level":3},
  {"text":"Which attribute marks the current page in navigation?","options":["aria-labelledby","aria-describedby","aria-current","aria-live","aria-expanded"],"correctIndex":2,"marks":1,"level":4},
  {"text":"Which attribute requests announcements for dynamic content?","options":["aria-expanded","aria-current","aria-labelledby","aria-describedby","aria-live"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Responsive design', $quiz$[
  {"text":"Which CSS feature adapts rules to viewport width?","options":["Container queries","clamp()","vw","Media queries","srcset"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which feature adapts styles to a parent element's available width?","options":["clamp()","vw","Container queries","srcset","Media queries"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which function sets fluid sizing with lower and upper limits?","options":["clamp()","srcset","vw","Container queries","Media queries"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which image attribute lists alternative source candidates?","options":["clamp()","Media queries","Container queries","vw","srcset"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which unit represents one percent of viewport width?","options":["clamp()","Media queries","Container queries","vw","srcset"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Tailwind CSS', $quiz$[
  {"text":"Which class enables flexbox layout?","options":["justify-between","flex","md:grid","flex-col","items-center"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which class arranges flex items vertically?","options":["items-center","md:grid","justify-between","flex-col","flex"],"correctIndex":3,"marks":1,"level":2},
  {"text":"Which class centers items along the cross axis?","options":["flex-col","justify-between","flex","md:grid","items-center"],"correctIndex":4,"marks":1,"level":3},
  {"text":"Which class distributes free space between items on the main axis?","options":["flex-col","justify-between","md:grid","flex","items-center"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which class enables grid display from the medium breakpoint upward?","options":["items-center","flex-col","md:grid","justify-between","flex"],"correctIndex":2,"marks":1,"level":5}
]$quiz$::jsonb),
('MySQL', $quiz$[
  {"text":"Which command shows the planned access path for a SELECT query?","options":["SHOW CREATE TABLE","SAVEPOINT","COMMIT","EXPLAIN","ROLLBACK"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which statement makes a transaction permanent?","options":["SHOW CREATE TABLE","EXPLAIN","COMMIT","SAVEPOINT","ROLLBACK"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which statement undoes an uncommitted InnoDB transaction?","options":["ROLLBACK","COMMIT","SHOW CREATE TABLE","SAVEPOINT","EXPLAIN"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which statement establishes a named partial rollback point?","options":["COMMIT","EXPLAIN","SHOW CREATE TABLE","SAVEPOINT","ROLLBACK"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which command displays a table's creation SQL?","options":["COMMIT","EXPLAIN","SAVEPOINT","SHOW CREATE TABLE","ROLLBACK"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('MongoDB', $quiz$[
  {"text":"Which method adds one document?","options":["aggregate","createIndex","updateOne","insertOne","findOne"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which method retrieves the first matching document?","options":["updateOne","insertOne","createIndex","findOne","aggregate"],"correctIndex":3,"marks":1,"level":2},
  {"text":"Which method changes fields on one matching document with $set?","options":["findOne","aggregate","insertOne","createIndex","updateOne"],"correctIndex":4,"marks":1,"level":3},
  {"text":"Which method executes a pipeline of stages?","options":["insertOne","findOne","updateOne","aggregate","createIndex"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which method defines a new lookup index?","options":["aggregate","findOne","createIndex","insertOne","updateOne"],"correctIndex":2,"marks":1,"level":5}
]$quiz$::jsonb),
('Redis', $quiz$[
  {"text":"Which command writes a string value to a key?","options":["EXPIRE","SET","INCR","TTL","GET"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which command reads a string value?","options":["INCR","EXPIRE","SET","TTL","GET"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which command assigns a lifetime in seconds to an existing key?","options":["GET","SET","EXPIRE","TTL","INCR"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which command returns the remaining lifetime in seconds?","options":["SET","EXPIRE","TTL","INCR","GET"],"correctIndex":2,"marks":1,"level":4},
  {"text":"Which command atomically adds one to an integer string?","options":["SET","GET","EXPIRE","TTL","INCR"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Database design', $quiz$[
  {"text":"Which constraint identifies each row uniquely and disallows nulls as the table identity?","options":["PRIMARY KEY","NOT NULL","UNIQUE","CHECK","FOREIGN KEY"],"correctIndex":0,"marks":1,"level":1},
  {"text":"Which constraint enforces a reference to a parent row?","options":["CHECK","UNIQUE","PRIMARY KEY","NOT NULL","FOREIGN KEY"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which constraint can enforce price greater than zero?","options":["CHECK","PRIMARY KEY","NOT NULL","UNIQUE","FOREIGN KEY"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which constraint prevents duplicate non-null values in a secondary identifier?","options":["FOREIGN KEY","PRIMARY KEY","NOT NULL","CHECK","UNIQUE"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which constraint requires a field to have a non-null value without requiring uniqueness?","options":["UNIQUE","PRIMARY KEY","FOREIGN KEY","CHECK","NOT NULL"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Indexing', $quiz$[
  {"text":"Which ordered tree index supports efficient range scans?","options":["B-tree","Hash index","Partial index","Composite index","Inverted index"],"correctIndex":0,"marks":1,"level":1},
  {"text":"Which index maps values to buckets for equality lookup?","options":["Hash index","Partial index","Composite index","B-tree","Inverted index"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which index maps search terms to lists of matching documents?","options":["B-tree","Inverted index","Partial index","Composite index","Hash index"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which index contains entries only for rows matching a predicate?","options":["Partial index","B-tree","Hash index","Composite index","Inverted index"],"correctIndex":0,"marks":1,"level":4},
  {"text":"Which index uses several columns as one lookup key?","options":["Hash index","Partial index","B-tree","Composite index","Inverted index"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Data analysis', $quiz$[
  {"text":"Which statistic sums observations and divides by their count?","options":["Mean","Median","Mode","Range","Interquartile range"],"correctIndex":0,"marks":1,"level":1},
  {"text":"Which statistic selects the middle of sorted values for an odd count?","options":["Mode","Median","Interquartile range","Range","Mean"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which statistic is the most frequent observation?","options":["Mean","Median","Mode","Interquartile range","Range"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which measure subtracts the minimum from the maximum?","options":["Median","Range","Mode","Mean","Interquartile range"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which measure subtracts the first quartile from the third?","options":["Median","Interquartile range","Mean","Mode","Range"],"correctIndex":1,"marks":1,"level":5}
]$quiz$::jsonb),
('Kubernetes', $quiz$[
  {"text":"Which resource groups containers sharing a network namespace?","options":["Service","ConfigMap","Deployment","Pod","PersistentVolumeClaim"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which resource manages rolling updates through ReplicaSets?","options":["PersistentVolumeClaim","Pod","Deployment","Service","ConfigMap"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which resource supplies a stable network endpoint across changing pods?","options":["ConfigMap","Service","Pod","Deployment","PersistentVolumeClaim"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which resource stores non-sensitive application configuration?","options":["Service","PersistentVolumeClaim","Deployment","Pod","ConfigMap"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which resource requests storage from the cluster?","options":["PersistentVolumeClaim","Deployment","Service","Pod","ConfigMap"],"correctIndex":0,"marks":1,"level":5}
]$quiz$::jsonb),
('CI/CD', $quiz$[
  {"text":"Which stage checks source style without running the program?","options":["Unit tests","Linting","Canary deployment","Build","Rollback"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which stage creates a deployable binary from source?","options":["Unit tests","Linting","Build","Rollback","Canary deployment"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which checks exercise isolated functions?","options":["Build","Rollback","Unit tests","Canary deployment","Linting"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which release pattern gradually exposes a new version to a small share of traffic?","options":["Linting","Rollback","Build","Canary deployment","Unit tests"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which action restores the previous release after a failure?","options":["Rollback","Build","Linting","Canary deployment","Unit tests"],"correctIndex":0,"marks":1,"level":5}
]$quiz$::jsonb),
('Linux', $quiz$[
  {"text":"Which command prints the current directory?","options":["du","pwd","df","ps","ls"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which command lists directory entries?","options":["ps","pwd","du","df","ls"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which command displays a snapshot of processes?","options":["ps","df","du","ls","pwd"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which command reports filesystem free space?","options":["ps","ls","du","df","pwd"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which command estimates the disk usage of a directory tree?","options":["ls","pwd","ps","df","du"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Bash', $quiz$[
  {"text":"Which expansion gives the previous command's exit status?","options":["$#","$$","$@","$?","$1"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which expansion gives the number of positional arguments?","options":["$#","$@","$1","$$","$?"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which expansion references the first positional argument?","options":["$1","$#","$@","$$","$?"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which expansion preserves all positional arguments individually when double quoted?","options":["$?","$#","$@","$$","$1"],"correctIndex":2,"marks":1,"level":4},
  {"text":"Which expansion gives the shell process ID?","options":["$?","$$","$#","$1","$@"],"correctIndex":1,"marks":1,"level":5}
]$quiz$::jsonb),
('Terraform', $quiz$[
  {"text":"Which command prepares providers and initializes the backend?","options":["terraform fmt","terraform plan","terraform init","terraform validate","terraform apply"],"correctIndex":2,"marks":1,"level":1},
  {"text":"Which command previews infrastructure changes?","options":["terraform fmt","terraform plan","terraform apply","terraform validate","terraform init"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which command carries out a proposed change set?","options":["terraform fmt","terraform init","terraform plan","terraform apply","terraform validate"],"correctIndex":3,"marks":1,"level":3},
  {"text":"Which command rewrites files in canonical style?","options":["terraform fmt","terraform apply","terraform validate","terraform init","terraform plan"],"correctIndex":0,"marks":1,"level":4},
  {"text":"Which command checks configuration consistency without planning remote changes?","options":["terraform apply","terraform fmt","terraform plan","terraform validate","terraform init"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Monitoring', $quiz$[
  {"text":"Which signal records individual timestamped events as messages?","options":["Counter","Logs","Histogram","Distributed traces","Gauge"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which signal follows one request across multiple services?","options":["Histogram","Logs","Gauge","Counter","Distributed traces"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which metric type accumulates requests and only decreases on reset?","options":["Logs","Gauge","Counter","Histogram","Distributed traces"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which metric type represents current queue depth?","options":["Distributed traces","Logs","Histogram","Gauge","Counter"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which metric type groups observations into latency buckets?","options":["Gauge","Histogram","Logs","Distributed traces","Counter"],"correctIndex":1,"marks":1,"level":5}
]$quiz$::jsonb),
('AWS', $quiz$[
  {"text":"Which service stores objects in buckets?","options":["EC2","Lambda","RDS","SQS","S3"],"correctIndex":4,"marks":1,"level":1},
  {"text":"Which service provides virtual machine instances?","options":["RDS","S3","EC2","Lambda","SQS"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which service runs event-triggered functions without managing servers?","options":["S3","EC2","RDS","SQS","Lambda"],"correctIndex":4,"marks":1,"level":3},
  {"text":"Which service manages relational database instances?","options":["EC2","S3","Lambda","RDS","SQS"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which service provides managed message queues?","options":["RDS","EC2","S3","Lambda","SQS"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Azure', $quiz$[
  {"text":"Which Azure service stores unstructured files in containers?","options":["AKS","Azure SQL Database","Azure Functions","Key Vault","Blob Storage"],"correctIndex":4,"marks":1,"level":1},
  {"text":"Which service executes event-driven functions?","options":["AKS","Azure SQL Database","Blob Storage","Key Vault","Azure Functions"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which service provides managed Kubernetes clusters?","options":["Blob Storage","Azure SQL Database","Azure Functions","Key Vault","AKS"],"correctIndex":4,"marks":1,"level":3},
  {"text":"Which service hosts managed SQL Server databases as a platform?","options":["Azure Functions","Blob Storage","AKS","Azure SQL Database","Key Vault"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which service centrally stores application secrets?","options":["Blob Storage","Key Vault","Azure Functions","AKS","Azure SQL Database"],"correctIndex":1,"marks":1,"level":5}
]$quiz$::jsonb),
('Google Cloud', $quiz$[
  {"text":"Which service provides virtual machines?","options":["BigQuery","Cloud Storage","Pub/Sub","Compute Engine","GKE"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which service stores objects in buckets?","options":["Compute Engine","Pub/Sub","Cloud Storage","BigQuery","GKE"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which service provides a serverless analytical warehouse?","options":["Cloud Storage","Compute Engine","GKE","BigQuery","Pub/Sub"],"correctIndex":3,"marks":1,"level":3},
  {"text":"Which service delivers messages through topics and subscriptions?","options":["Cloud Storage","Pub/Sub","Compute Engine","GKE","BigQuery"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which service manages Kubernetes clusters?","options":["GKE","Cloud Storage","Pub/Sub","Compute Engine","BigQuery"],"correctIndex":0,"marks":1,"level":5}
]$quiz$::jsonb),
('Cloud security', $quiz$[
  {"text":"Which principle gives users only the permissions needed for their tasks?","options":["Network segmentation","Least privilege","Audit logs","Secrets manager","Multi-factor authentication"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which control requires verification using distinct factor types?","options":["Least privilege","Secrets manager","Audit logs","Network segmentation","Multi-factor authentication"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which control separates workloads into traffic boundaries?","options":["Least privilege","Secrets manager","Network segmentation","Audit logs","Multi-factor authentication"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which records document administrative actions for review?","options":["Audit logs","Secrets manager","Network segmentation","Least privilege","Multi-factor authentication"],"correctIndex":0,"marks":1,"level":4},
  {"text":"Which service stores application credentials outside source code?","options":["Secrets manager","Multi-factor authentication","Audit logs","Least privilege","Network segmentation"],"correctIndex":0,"marks":1,"level":5}
]$quiz$::jsonb),
('Serverless', $quiz$[
  {"text":"Which term describes initialization delay for a fresh execution environment?","options":["Cold start","Dead-letter queue","Timeout","Idempotency","Concurrency"],"correctIndex":0,"marks":1,"level":1},
  {"text":"Which setting limits how long a function can run?","options":["Idempotency","Timeout","Dead-letter queue","Cold start","Concurrency"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which property makes repeated delivery safe for a write operation?","options":["Idempotency","Concurrency","Dead-letter queue","Timeout","Cold start"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which destination receives events after retry attempts are exhausted?","options":["Timeout","Concurrency","Dead-letter queue","Cold start","Idempotency"],"correctIndex":2,"marks":1,"level":4},
  {"text":"Which measure counts simultaneous function executions?","options":["Concurrency","Cold start","Dead-letter queue","Idempotency","Timeout"],"correctIndex":0,"marks":1,"level":5}
]$quiz$::jsonb),
('JUnit', $quiz$[
  {"text":"Which JUnit Jupiter annotation marks a regular test method?","options":["@BeforeEach","@Disabled","@Test","@ParameterizedTest","@AfterEach"],"correctIndex":2,"marks":1,"level":1},
  {"text":"Which annotation runs setup before each test?","options":["@Disabled","@AfterEach","@Test","@ParameterizedTest","@BeforeEach"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which annotation runs cleanup after every test?","options":["@Test","@Disabled","@ParameterizedTest","@BeforeEach","@AfterEach"],"correctIndex":4,"marks":1,"level":3},
  {"text":"Which annotation disables a test?","options":["@Disabled","@ParameterizedTest","@BeforeEach","@AfterEach","@Test"],"correctIndex":0,"marks":1,"level":4},
  {"text":"Which annotation runs a test with multiple supplied argument sets?","options":["@Test","@Disabled","@ParameterizedTest","@AfterEach","@BeforeEach"],"correctIndex":2,"marks":1,"level":5}
]$quiz$::jsonb),
('Mockito', $quiz$[
  {"text":"Which method creates a test double without wrapping a real instance?","options":["verify","mock","spy","times","when"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which method wraps a real instance for partial mocking?","options":["when","spy","verify","times","mock"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which method checks that an interaction occurred?","options":["times","mock","spy","when","verify"],"correctIndex":4,"marks":1,"level":3},
  {"text":"Which method starts return-value stubbing in the usual thenReturn syntax?","options":["verify","times","mock","spy","when"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which method specifies an exact invocation count for verification?","options":["when","mock","times","spy","verify"],"correctIndex":2,"marks":1,"level":5}
]$quiz$::jsonb),
('Postman', $quiz$[
  {"text":"Which feature organizes related requests into a reusable group?","options":["Pre-request script","Environment","Collection Runner","Collection","Post-response script"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which feature switches variable values between staging and production?","options":["Environment","Collection","Post-response script","Pre-request script","Collection Runner"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which feature prepares data immediately before sending a request?","options":["Environment","Collection","Pre-request script","Post-response script","Collection Runner"],"correctIndex":2,"marks":1,"level":3},
  {"text":"Which script checks the received response?","options":["Environment","Collection","Post-response script","Collection Runner","Pre-request script"],"correctIndex":2,"marks":1,"level":4},
  {"text":"Which tool executes a collection repeatedly with a data file?","options":["Pre-request script","Environment","Collection","Collection Runner","Post-response script"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Playwright', $quiz$[
  {"text":"Which method finds a button by accessible role and name?","options":["selectOption","getByRole","fill","screenshot","getByLabel"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which method finds an input by its associated label?","options":["fill","selectOption","getByRole","screenshot","getByLabel"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which locator method replaces text in an input?","options":["fill","getByLabel","getByRole","selectOption","screenshot"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which locator method chooses an option from a native dropdown?","options":["getByLabel","screenshot","fill","getByRole","selectOption"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which page method captures a visual image of the page?","options":["getByRole","selectOption","getByLabel","screenshot","fill"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Unit testing', $quiz$[
  {"text":"Which phase creates inputs before the operation under test?","options":["Arrange","Act","Stub","Assert","Boundary value analysis"],"correctIndex":0,"marks":1,"level":1},
  {"text":"Which phase invokes the operation under test?","options":["Act","Boundary value analysis","Assert","Stub","Arrange"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which phase compares actual and expected outcomes?","options":["Act","Assert","Arrange","Boundary value analysis","Stub"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which test double returns predetermined answers without verifying calls?","options":["Arrange","Act","Assert","Stub","Boundary value analysis"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which test technique checks values immediately around a permitted limit?","options":["Act","Arrange","Assert","Stub","Boundary value analysis"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Integration testing', $quiz$[
  {"text":"Which technique checks agreement between provider and consumer message formats?","options":["Contract testing","Data fixture","Smoke test","Testcontainers","Transaction rollback"],"correctIndex":0,"marks":1,"level":1},
  {"text":"Which tool starts disposable database containers for tests?","options":["Testcontainers","Data fixture","Transaction rollback","Contract testing","Smoke test"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which technique undoes transactional database changes after a test?","options":["Testcontainers","Transaction rollback","Smoke test","Contract testing","Data fixture"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which mechanism prepares known rows before a test?","options":["Contract testing","Testcontainers","Transaction rollback","Data fixture","Smoke test"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which check exercises a minimal critical path after deployment?","options":["Data fixture","Contract testing","Testcontainers","Smoke test","Transaction rollback"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Communication', $quiz$[
  {"text":"A request has two plausible meanings. What should you do before implementation?","options":["Share steps and expected versus actual results","Summarize decisions and owners","Ask a clarifying question","Explain the impact and revised estimate","Paraphrase their message"],"correctIndex":2,"marks":1,"level":1},
  {"text":"How can you check your understanding by restating what someone said?","options":["Share steps and expected versus actual results","Paraphrase their message","Explain the impact and revised estimate","Ask a clarifying question","Summarize decisions and owners"],"correctIndex":1,"marks":1,"level":2},
  {"text":"A colleague needs to reproduce a bug. What should you provide?","options":["Paraphrase their message","Ask a clarifying question","Summarize decisions and owners","Explain the impact and revised estimate","Share steps and expected versus actual results"],"correctIndex":4,"marks":1,"level":3},
  {"text":"What should you send after a meeting to document agreed responsibilities?","options":["Paraphrase their message","Explain the impact and revised estimate","Ask a clarifying question","Summarize decisions and owners","Share steps and expected versus actual results"],"correctIndex":3,"marks":1,"level":4},
  {"text":"A dependency will delay delivery. What update helps planning?","options":["Ask a clarifying question","Summarize decisions and owners","Explain the impact and revised estimate","Share steps and expected versus actual results","Paraphrase their message"],"correctIndex":2,"marks":1,"level":5}
]$quiz$::jsonb),
('Teamwork', $quiz$[
  {"text":"Two people are implementing the same ticket independently. What should they coordinate?","options":["Agree on ownership and divide scope","Pair on a small example","Compare prototypes against agreed criteria","Document the onboarding steps","Hold a retrospective"],"correctIndex":0,"marks":1,"level":1},
  {"text":"A teammate is blocked by an unfamiliar library. What offers immediate hands-on support?","options":["Agree on ownership and divide scope","Pair on a small example","Document the onboarding steps","Compare prototypes against agreed criteria","Hold a retrospective"],"correctIndex":1,"marks":1,"level":2},
  {"text":"A team repeats the same handoff problems each sprint. What meeting helps improve the process?","options":["Agree on ownership and divide scope","Pair on a small example","Compare prototypes against agreed criteria","Hold a retrospective","Document the onboarding steps"],"correctIndex":3,"marks":1,"level":3},
  {"text":"Two technical approaches are disputed. What resolves the choice using evidence?","options":["Agree on ownership and divide scope","Hold a retrospective","Compare prototypes against agreed criteria","Pair on a small example","Document the onboarding steps"],"correctIndex":2,"marks":1,"level":4},
  {"text":"A new teammate needs recurring setup instructions. What creates a reusable resource?","options":["Hold a retrospective","Agree on ownership and divide scope","Pair on a small example","Document the onboarding steps","Compare prototypes against agreed criteria"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Problem solving', $quiz$[
  {"text":"What establishes the desired outcome before comparing solutions?","options":["Define success criteria","Add a regression test","Vary one factor at a time","Reproduce the issue","Isolate dependencies"],"correctIndex":0,"marks":1,"level":1},
  {"text":"What confirms a reported fault can be observed consistently?","options":["Add a regression test","Define success criteria","Vary one factor at a time","Reproduce the issue","Isolate dependencies"],"correctIndex":3,"marks":1,"level":2},
  {"text":"What narrows a failing workflow to one component?","options":["Reproduce the issue","Vary one factor at a time","Define success criteria","Add a regression test","Isolate dependencies"],"correctIndex":4,"marks":1,"level":3},
  {"text":"What checks a suspected cause under controlled conditions?","options":["Define success criteria","Reproduce the issue","Isolate dependencies","Add a regression test","Vary one factor at a time"],"correctIndex":4,"marks":1,"level":4},
  {"text":"What protects against a fixed defect returning unnoticed?","options":["Add a regression test","Define success criteria","Vary one factor at a time","Reproduce the issue","Isolate dependencies"],"correctIndex":0,"marks":1,"level":5}
]$quiz$::jsonb),
('Time management', $quiz$[
  {"text":"Which technique reserves a calendar period for focused work?","options":["Time blocking","Eisenhower matrix","Critical path method","Pomodoro technique","Buffer allocation"],"correctIndex":0,"marks":1,"level":1},
  {"text":"Which framework groups tasks by urgency and importance?","options":["Critical path method","Buffer allocation","Eisenhower matrix","Time blocking","Pomodoro technique"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which technique alternates short focus sessions with breaks?","options":["Pomodoro technique","Eisenhower matrix","Buffer allocation","Critical path method","Time blocking"],"correctIndex":0,"marks":1,"level":3},
  {"text":"Which practice allows for unexpected delays in an estimate?","options":["Time blocking","Eisenhower matrix","Pomodoro technique","Critical path method","Buffer allocation"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which method identifies the longest chain of dependent tasks in a project schedule?","options":["Eisenhower matrix","Pomodoro technique","Buffer allocation","Critical path method","Time blocking"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('REST APIs', $quiz$[
  {"text":"Which HTTP method retrieves a representation without requesting a state change?","options":["POST","PATCH","DELETE","GET","PUT"],"correctIndex":3,"marks":1,"level":1},
  {"text":"Which method typically submits data to a collection to create a server-named resource?","options":["PATCH","GET","POST","PUT","DELETE"],"correctIndex":2,"marks":1,"level":2},
  {"text":"Which method requests idempotent replacement at a known URI?","options":["DELETE","PUT","PATCH","GET","POST"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which method requests partial modification using a change document?","options":["POST","PATCH","DELETE","PUT","GET"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which method requests removal of a resource mapping?","options":["PATCH","PUT","POST","GET","DELETE"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Node.js', $quiz$[
  {"text":"Which built-in module reads files?","options":["node:worker_threads","node:fs","node:http","node:events","node:path"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which module joins filesystem path segments across platforms?","options":["node:path","node:events","node:http","node:fs","node:worker_threads"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which module provides a basic HTTP server?","options":["node:path","node:http","node:worker_threads","node:fs","node:events"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which module exports EventEmitter?","options":["node:http","node:events","node:path","node:worker_threads","node:fs"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which module runs CPU-intensive JavaScript on separate threads in one process?","options":["node:events","node:path","node:http","node:fs","node:worker_threads"],"correctIndex":4,"marks":1,"level":5}
]$quiz$::jsonb),
('Express', $quiz$[
  {"text":"Which method registers general middleware on an application?","options":["express.json","app.use","res.json","req.params","req.query"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which built-in middleware parses JSON request bodies?","options":["express.json","app.use","req.query","res.json","req.params"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which property contains named route parameters?","options":["app.use","req.query","express.json","res.json","req.params"],"correctIndex":4,"marks":1,"level":3},
  {"text":"Which property contains parsed query string values?","options":["req.params","express.json","req.query","app.use","res.json"],"correctIndex":2,"marks":1,"level":4},
  {"text":"Which method sends a JSON response?","options":["req.query","req.params","app.use","res.json","express.json"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Django', $quiz$[
  {"text":"Which command generates migration files from model changes?","options":["collectstatic","runserver","createsuperuser","migrate","makemigrations"],"correctIndex":4,"marks":1,"level":1},
  {"text":"Which command applies pending database migrations?","options":["makemigrations","migrate","runserver","collectstatic","createsuperuser"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which command starts the development web server?","options":["makemigrations","runserver","collectstatic","migrate","createsuperuser"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which command creates an administrative account?","options":["makemigrations","createsuperuser","collectstatic","migrate","runserver"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which command gathers static assets into the configured destination?","options":["runserver","createsuperuser","makemigrations","collectstatic","migrate"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('FastAPI', $quiz$[
  {"text":"Which helper declares a reusable dependency for a route?","options":["HTTPException","Query","Depends","Header","BackgroundTasks"],"correctIndex":2,"marks":1,"level":1},
  {"text":"Which helper adds validation metadata to query parameters?","options":["Query","Header","HTTPException","Depends","BackgroundTasks"],"correctIndex":0,"marks":1,"level":2},
  {"text":"Which helper declares a parameter from HTTP request headers?","options":["Depends","HTTPException","BackgroundTasks","Query","Header"],"correctIndex":4,"marks":1,"level":3},
  {"text":"Which exception signals an HTTP error with a status code?","options":["HTTPException","BackgroundTasks","Header","Query","Depends"],"correctIndex":0,"marks":1,"level":4},
  {"text":"Which object schedules work after a response is sent in the same application?","options":["Header","BackgroundTasks","HTTPException","Query","Depends"],"correctIndex":1,"marks":1,"level":5}
]$quiz$::jsonb),
('Hibernate', $quiz$[
  {"text":"Which annotation marks a persistent entity class?","options":["@Id","@ManyToOne","@Entity","@GeneratedValue","@Version"],"correctIndex":2,"marks":1,"level":1},
  {"text":"Which annotation marks its primary key field?","options":["@ManyToOne","@Id","@Entity","@GeneratedValue","@Version"],"correctIndex":1,"marks":1,"level":2},
  {"text":"Which annotation controls generated identifier values?","options":["@ManyToOne","@GeneratedValue","@Id","@Entity","@Version"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which annotation maps many orders to one customer on the order side?","options":["@GeneratedValue","@Version","@Id","@ManyToOne","@Entity"],"correctIndex":3,"marks":1,"level":4},
  {"text":"Which annotation marks the optimistic locking field?","options":["@GeneratedValue","@ManyToOne","@Id","@Version","@Entity"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('Microservices', $quiz$[
  {"text":"Which pattern provides a single entry point for client requests?","options":["Transactional outbox","API gateway","Circuit breaker","Service discovery","Saga"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which pattern stops calls temporarily after repeated dependency failures?","options":["Service discovery","API gateway","Transactional outbox","Circuit breaker","Saga"],"correctIndex":3,"marks":1,"level":2},
  {"text":"Which mechanism locates changing service instances by logical name?","options":["Saga","Service discovery","Transactional outbox","Circuit breaker","API gateway"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which pattern coordinates local transactions with compensating actions?","options":["Circuit breaker","Saga","Transactional outbox","API gateway","Service discovery"],"correctIndex":1,"marks":1,"level":4},
  {"text":"Which pattern stores outgoing events alongside business updates in one database transaction?","options":["Saga","API gateway","Service discovery","Transactional outbox","Circuit breaker"],"correctIndex":3,"marks":1,"level":5}
]$quiz$::jsonb),
('GraphQL', $quiz$[
  {"text":"Which operation requests read-only data?","options":["Mutation","Query","Subscription","Alias","Fragment"],"correctIndex":1,"marks":1,"level":1},
  {"text":"Which operation requests a data change?","options":["Alias","Fragment","Query","Subscription","Mutation"],"correctIndex":4,"marks":1,"level":2},
  {"text":"Which operation receives ongoing event updates?","options":["Fragment","Subscription","Mutation","Query","Alias"],"correctIndex":1,"marks":1,"level":3},
  {"text":"Which construct names a reusable selection of fields?","options":["Mutation","Query","Subscription","Alias","Fragment"],"correctIndex":4,"marks":1,"level":4},
  {"text":"Which feature renames a field in the response?","options":["Alias","Query","Mutation","Fragment","Subscription"],"correctIndex":0,"marks":1,"level":5}
]$quiz$::jsonb)
)
INSERT INTO assessment(skill_id,title,duration_minutes,questions)
SELECT s.id, s.name || ' essentials', 5, b.questions
FROM banks b JOIN skills s ON lower(s.name) = lower(b.skill)
WHERE NOT EXISTS (SELECT 1 FROM assessment a WHERE a.skill_id=s.id AND a.active)
ORDER BY s.id;
